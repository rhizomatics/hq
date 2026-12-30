#!/usr/bin/env python3
"""A lease on production services for a machine that holds no production secrets.

The production side opens one SSH connection to the dev side. It carries the leased services, and a socket that answers
for their secrets. Closing it ends both. The design and its limits are in HQ's projects/active/vault-homes.md; setting it
up is in setup.md, in the folder above.

On production, by a person:      remote_lease.py open <service>...
On dev, by an agent or a person: remote_lease.py listen | status | end | run <service> -- <command>
"""

import argparse
import json
import os
import re
import signal
import subprocess
import sys
import tempfile
import time
import tomllib
from pathlib import Path
from urllib.parse import urlsplit

MANIFEST = "LEASE_MANIFEST"
STATE = Path(os.environ.get("REMOTE_LEASE_STATE", Path.home() / ".local/state/remote-lease"))
SOCKET = STATE / "secrets.sock"


def toml_config(names: list[str], provider: bool) -> str:
    """fnox config for the forwarded names: read from the environment to serve them, or from the socket to use them."""
    lines = ["root = true", "[forward]", f"secrets = {json.dumps(names)}"]
    if provider:  # a forwarded secret needs a provider and a value here, though neither is used
        lines += ["[providers.forwarded]", 'type = "plain"']
    lines.append("[secrets]")
    body = '{ provider = "forwarded", value = "not-forwarded", if_missing = "error" }' if provider else '{ if_missing = "error" }'
    return "\n".join(lines + [f"{name} = {body}" for name in names]) + "\n"


# --- production side ---


def load_config() -> dict:
    path = Path(os.environ.get("REMOTE_LEASE_CONFIG", "/config/lease.toml"))
    try:
        return tomllib.loads(path.read_text())
    except (OSError, tomllib.TOMLDecodeError) as e:
        sys.exit(f"Can't read {path}: {e}")


def open_lease(names: list[str]) -> None:
    """Ask for the passphrase, by reading the leased secrets with fnox, which then runs `hold` with them."""
    if not sys.stdin.isatty():
        sys.exit("Opening a lease needs a terminal: a person runs it, and types the passphrase")
    config = load_config()
    unknown = [n for n in names if n not in config["services"]]
    if unknown:
        sys.exit(f"Not a service that can be leased: {', '.join(unknown)}. There are: {', '.join(config['services'])}")
    names = list(dict.fromkeys(names))
    secrets = [s for n in names for s in config["services"][n]["secrets"]]
    if len(secrets) != len(set(secrets)):
        sys.exit("Two of these services have a secret of the same name: lease them one at a time")
    command = ["fnox", "-c", config["vault"], "--no-daemon", "--if-missing", "error"]
    for n in names:
        command += ["-P", config["services"][n].get("profile", f"prod-{n}")]
    command += ["exec", *(a for s in secrets for a in ("--only", s)), "--", sys.executable, __file__, "hold", *names]
    os.execvp(command[0], command)


def hold(names: list[str]) -> None:
    """Hold the connection open until the time limit. The secrets are in this process's environment; the key isn't."""
    config = load_config()
    seconds = int(config.get("max_minutes", 60) * 60)
    values, manifest, forwards = {}, {}, []
    for n in names:
        service = config["services"][n]
        for s in service["secrets"]:
            values[s] = os.environ.get(s, "")
            if not values[s]:
                sys.exit(f"Lease NOT opened: {s} wasn't decrypted (wrong passphrase?)")
        url = urlsplit(values[service["url"]])
        if url.scheme not in ("http", "https") or not url.hostname:
            sys.exit(f"Lease NOT opened: {service['url']} isn't an http or https address")
        port = url.port or (443 if url.scheme == "https" else 80)
        forwards += ["-R", f"127.0.0.1:{service['port']}:{url.hostname}:{port}"]
        # a certificate only matches the service's own name, so https keeps it, and dev needs a hosts entry for it
        host = "127.0.0.1" if url.scheme == "http" else url.hostname
        values[service["url"]] = f"{url.scheme}://{host}:{service['port']}{url.path}"
        manifest[n] = service["secrets"]
    values[MANIFEST] = json.dumps({"services": manifest, "ends": int(time.time()) + seconds})

    plain = {k: v for k, v in os.environ.items() if k not in values}
    children: list[subprocess.Popen] = []

    def stop(*_: object) -> None:
        raise SystemExit(0)

    for sig in (signal.SIGTERM, signal.SIGINT, signal.SIGHUP):
        signal.signal(sig, stop)
    with tempfile.TemporaryDirectory(prefix="lease-") as tmp:
        sock = Path(tmp) / "serve.sock"
        (Path(tmp) / "fnox.toml").write_text(toml_config(list(values), provider=False))
        # `timeout` ends each child by itself, even if this process is killed outright
        limit = ["timeout", "--kill-after=5", str(seconds)]
        try:
            serve = [*limit, "fnox", "-c", f"{tmp}/fnox.toml", "--no-daemon", "forward", "serve", "--socket", str(sock)]
            children.append(subprocess.Popen(serve, env=plain | values, cwd=tmp, stdin=subprocess.DEVNULL))
            for _ in range(50):
                if sock.exists() or children[0].poll() is not None:
                    break
                time.sleep(0.1)
            ssh = [*limit, "ssh", "-F", config["ssh_config"], "-N", "-T", "-o", "ExitOnForwardFailure=yes"]
            ssh += ["-o", "BatchMode=yes", "-o", "ServerAliveInterval=5", "-o", "ServerAliveCountMax=2"]
            ssh += [*forwards, "-R", f"{config['dev_socket']}:{sock}", config["dev_host"]]
            children.append(subprocess.Popen(ssh, env=plain, stdin=subprocess.DEVNULL))
            time.sleep(3)
            if all(c.poll() is None for c in children):
                print(f"Lease open for {', '.join(names)}, for {seconds // 60} minutes at most. Ctrl-C ends it.", flush=True)
            while all(c.poll() is None for c in children):
                time.sleep(0.5)
        finally:
            for c in children:
                if c.poll() is None:
                    c.terminate()
            for c in children:
                try:
                    c.wait(5)
                except subprocess.TimeoutExpired:
                    c.kill()
            print("Lease ended.", flush=True)


# --- dev side ---


def sshd_pid() -> int | None:
    try:
        pid = int((STATE / "sshd.pid").read_text())
        return pid if b"sshd" in Path(f"/proc/{pid}/cmdline").read_bytes() else None
    except (OSError, ValueError):
        return None


def listen(port: int) -> None:
    """Start an SSH server of this user's own, which accepts only the production side's key, and only for forwarding."""
    STATE.mkdir(parents=True, exist_ok=True, mode=0o700)
    STATE.chmod(0o700)
    keys = STATE / "production.pub"
    if not keys.exists():
        sys.exit(f"Put the production side's public key in {keys} first")
    if sshd_pid():
        print("Listening already")
        return
    root = Path(os.environ.get("REMOTE_LEASE_SSHD_ROOT", "/"))
    if not (STATE / "host_key").exists():
        subprocess.run(["ssh-keygen", "-q", "-t", "ed25519", "-N", "", "-f", STATE / "host_key"], check=True)
    allowed = [k for k in keys.read_text().splitlines() if re.match(r"(ssh|ecdsa|sk)-", k)]
    limits = 'restrict,port-forwarding,permitlisten="127.0.0.1:*",command="/bin/false"'
    (STATE / "authorized_keys").write_text("".join(f"{limits} {k}\n" for k in allowed))
    (STATE / "authorized_keys").chmod(0o600)
    settings = {
        "Port": port, "PidFile": STATE / "sshd.pid", "HostKey": STATE / "host_key",
        "AuthorizedKeysFile": STATE / "authorized_keys", "AuthenticationMethods": "publickey", "UsePAM": "no",
        "PasswordAuthentication": "no", "KbdInteractiveAuthentication": "no",
        "AllowTcpForwarding": "remote", "AllowStreamLocalForwarding": "remote", "GatewayPorts": "no",
        "StreamLocalBindUnlink": "yes", "StreamLocalBindMask": "0177",
        "ClientAliveInterval": 5, "ClientAliveCountMax": 2,
        "SshdSessionPath": root / "usr/lib/openssh/sshd-session", "SshdAuthPath": root / "usr/lib/openssh/sshd-auth",
    }  # fmt: skip
    (STATE / "sshd_config").write_text("".join(f"{k} {v}\n" for k, v in settings.items()))
    # full paths: sshd starts itself again for each connection, from another directory
    env = dict(os.environ)
    if root != Path("/"):  # unpacked from packages rather than installed, so with its libraries beside it
        env["LD_LIBRARY_PATH"] = ":".join(str(p) for p in root.glob("usr/lib/*-linux-gnu"))
    subprocess.run([root / "usr/sbin/sshd", "-f", STATE / "sshd_config", "-E", STATE / "sshd.log"], env=env, check=True)
    print(f"Listening on port {port}")


def fnox(names: list[str], *args: str, **kwargs: object) -> subprocess.CompletedProcess:
    with tempfile.TemporaryDirectory(prefix="lease-") as tmp:
        (Path(tmp) / "fnox.toml").write_text(toml_config(names, provider=True))
        command = ["fnox", "-c", f"{tmp}/fnox.toml", "--no-daemon", "--non-interactive", *args]
        return subprocess.run(command, env=os.environ | {"FNOX_FORWARD_SOCK": str(SOCKET)}, check=False, **kwargs)


def current() -> dict | None:
    if not SOCKET.exists():
        return None
    try:
        got = fnox([MANIFEST], "get", MANIFEST, capture_output=True, text=True, timeout=15)
        return json.loads(got.stdout) if got.returncode == 0 else None
    except (ValueError, subprocess.TimeoutExpired):
        return None


def ask(service: str) -> str:
    return f"ask the maintainer, saying why, to open a lease for {service} on the production machine"


def status() -> None:
    lease = current()
    if lease:
        left = max(0, lease["ends"] - int(time.time())) // 60
        print(f"Lease open for {', '.join(lease['services'])}: about {left} minutes left")
    else:
        print("No lease open")
    print("Listening for one" if sshd_pid() else "Not listening: run `listen` before asking for one")


def run(service: str, command: list[str]) -> int:
    lease = current()
    if not lease:
        sys.exit(f"No lease open for {service} ({ask(service)})")
    if service not in lease["services"]:
        sys.exit(f"The open lease ({', '.join(lease['services'])}) doesn't cover {service} ({ask(service)})")
    return fnox(lease["services"][service], "exec", "--redact", "--", *command).returncode


def end() -> None:
    """Stop the SSH server and its connections, which ends the lease on the production side too."""
    pid = sshd_pid()
    if pid:
        for p in Path("/proc").glob("[0-9]*"):
            try:
                parent = re.search(r"^PPid:\s*(\d+)", (p / "status").read_text(), re.MULTILINE)
                if parent and int(parent[1]) == pid:
                    os.kill(int(p.name), signal.SIGTERM)
            except (OSError, ValueError):
                continue
        os.kill(pid, signal.SIGTERM)
    time.sleep(1)
    if current():
        sys.exit("The lease is STILL OPEN: end it on the production machine")
    SOCKET.unlink(missing_ok=True)
    print("No lease open, and not listening")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("open", "hold"):
        commands.add_parser(name).add_argument("services", nargs="+")
    commands.add_parser("listen").add_argument("--port", type=int, default=2222)
    commands.add_parser("status")
    commands.add_parser("end")
    runner = commands.add_parser("run")
    runner.add_argument("service")
    runner.add_argument("argv", nargs=argparse.REMAINDER)
    args = parser.parse_args()
    if args.command == "open":
        open_lease(args.services)
    elif args.command == "hold":
        hold(args.services)
    elif args.command == "listen":
        listen(args.port)
    elif args.command == "status":
        status()
    elif args.command == "end":
        end()
    else:
        argv = args.argv[1:] if args.argv[:1] == ["--"] else args.argv
        if not argv:
            sys.exit("Say what to run, after --")
        sys.exit(run(args.service, argv))


if __name__ == "__main__":
    main()
