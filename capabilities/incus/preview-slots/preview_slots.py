#!/usr/bin/env python3
"""Launch previews in a small pool of fixed slots, on whichever dev server has room.

    preview_slots.py launch <image> <name> --service homeassistant [--memory 2GiB] [--days 7] [--replace] [-c key=value ...]
    preview_slots.py url <name> [--service signalk]     # what to open in a browser
    preview_slots.py where <name>                       # <remote>:<name>, for incus exec, file push and so on
    preview_slots.py list
    preview_slots.py remove <name>
    preview_slots.py tidy                               # delete the ones past their date

A slot is a fixed address on the agents' bridge, to which the server's owner forwards one host port per service. An
instance holds a slot by having its address, so there is no other record to go stale. Servers and slots come from
~/.config/hq/preview-slots.toml (preview-slots.example.toml). Python's standard library and the incus client only.
"""

import argparse
import datetime
import json
import os
import re
import subprocess
import sys
import tomllib
from pathlib import Path

CONFIG = Path(os.environ.get("PREVIEW_SLOTS_CONFIG", "~/.config/hq/preview-slots.toml")).expanduser()
UNITS = {"": 1, "KB": 10**3, "MB": 10**6, "GB": 10**9, "KiB": 2**10, "MiB": 2**20, "GiB": 2**30}
TAKEN = "already defined on another NIC"  # what Incus says when another instance has the address


def incus(*args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(["incus", *args], check=False, capture_output=True, text=True, stdin=subprocess.DEVNULL)
    if check and result.returncode:
        raise SystemExit(f"incus {args[0]}: {result.stderr.strip()}")
    return result


def size(text: str) -> int:
    match = re.fullmatch(r"(\d+)([KMG]i?B)?", text)
    if not match:
        raise SystemExit(f"{text}: not a size such as 2GiB")
    return int(match[1]) * UNITS[match[2] or ""]


class Server:
    def __init__(self, spec: dict) -> None:
        self.remote, self.host = spec["remote"], spec["host"]
        self.project, self.slots = spec.get("project", "agents"), spec["slots"]
        self.found: list[dict] = []
        self.free_memory = 0
        self.problem = ""

    def read(self) -> "Server":
        listed = incus("list", f"{self.remote}:", "--project", self.project, "-f", "json", check=False)
        state = incus("query", f"{self.remote}:/1.0/projects/{self.project}/state", check=False)
        if listed.returncode or state.returncode:
            self.problem = (listed.stderr or state.stderr).strip()
            return self
        self.found = json.loads(listed.stdout)
        memory = json.loads(state.stdout)["resources"]["memory"]
        self.free_memory = memory["limit"] - memory["usage"] if memory["limit"] >= 0 else sys.maxsize
        return self

    def slot(self, instance: dict) -> int | None:
        """The number of the slot this instance holds, running or not."""
        for device in instance["expanded_devices"].values():
            if device.get("ipv4.address") in self.slots:
                return self.slots.index(device["ipv4.address"]) + 1
        return None

    def free_slots(self) -> list[int]:
        held = {self.slot(instance) for instance in self.found}
        return [number for number in range(1, len(self.slots) + 1) if number not in held]


class Pool:
    def __init__(self) -> None:
        if not CONFIG.is_file():
            raise SystemExit(f"{CONFIG} isn't there: this machine has no preview slots (see hq's capabilities/incus/preview-slots)")
        config = tomllib.loads(CONFIG.read_text())
        self.services: dict[str, int] = config["services"]
        self.servers = [Server(spec).read() for spec in config["server"]]
        for server in self.servers:
            if server.problem:
                print(f"{server.remote}: skipped, {server.problem}", file=sys.stderr)

    def find(self, name: str) -> tuple[Server, dict] | None:
        for server in self.servers:
            for instance in server.found:
                if instance["name"] == name:
                    return server, instance
        return None

    def get(self, name: str) -> tuple[Server, dict]:
        if not (found := self.find(name)):
            raise SystemExit(f"{name}: no such preview")
        return found

    def url(self, server: Server, instance: dict, service: str = "") -> str:
        service = service or instance["config"].get("user.hq.service", "")
        if service not in self.services:
            raise SystemExit(f"{service or 'no service'}: choose from {', '.join(self.services)}")
        number = server.slot(instance)
        return f"http://{server.host}:{self.services[service] + number}" if number else ""


def delete(server: Server, name: str) -> None:
    incus("delete", "--force", f"{server.remote}:{name}", "--project", server.project)


def launch(pool: Pool, args: argparse.Namespace) -> None:
    if args.service not in pool.services:
        raise SystemExit(f"{args.service}: choose from {', '.join(pool.services)}")
    if found := pool.find(args.name):
        if not args.replace:
            raise SystemExit(f"{args.name} is already on {found[0].remote}: --replace deletes it first")
        delete(found[0], args.name)
        found[0].read()
    need = size(args.memory)
    options = [word for setting in args.config for word in ("-c", setting)]
    fits = [server for server in pool.servers if not server.problem and server.free_memory >= need and server.free_slots()]
    expires = datetime.date.today() + datetime.timedelta(days=args.days)
    for server in sorted(fits, key=lambda server: -server.free_memory):
        target = f"{server.remote}:{args.name}"
        for number in server.free_slots():
            incus(
                "create", args.image, target, "--project", server.project,
                "-d", f"eth0,ipv4.address={server.slots[number - 1]}", "-c", f"limits.memory={args.memory}",
                "-c", f"user.hq.repo={args.repo}", "-c", "user.hq.kind=preview",
                "-c", f"user.hq.service={args.service}", "-c", f"user.hq.expires={expires}", *options,
            )  # fmt: skip
            started = incus("start", target, "--project", server.project, check=False)
            if not started.returncode:
                print(pool.url(*Pool().get(args.name)))
                return
            delete(server, args.name)  # a failed start leaves it behind, holding the slot
            if TAKEN not in started.stderr:
                raise SystemExit(f"incus start: {started.stderr.strip()}")
    raise SystemExit(f"no server has a free slot and {args.memory} of memory: `list` shows what's using them")


def show(pool: Pool) -> None:
    for server in pool.servers:
        if server.problem:
            continue
        held = {server.slot(instance): instance for instance in server.found}
        for number in range(1, len(server.slots) + 1):
            if instance := held.get(number):
                config = instance["config"]
                until, repo = config.get("user.hq.expires", "no date"), config.get("user.hq.repo", "")
                url = pool.url(server, instance) if "user.hq.service" in config else ""
                print(f"{server.remote} {number}  {instance['name']}  {instance['status'].lower()}  {repo}  until {until}  {url}")
            else:
                print(f"{server.remote} {number}  free")


def tidy(pool: Pool) -> None:
    today = datetime.date.today().isoformat()
    for server in pool.servers:
        for instance in server.found:
            if (expires := instance["config"].get("user.hq.expires")) and expires < today:
                delete(server, instance["name"])
                print(f"{server.remote}: deleted {instance['name']}, which expired on {expires}")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    launching = commands.add_parser("launch")
    launching.add_argument("image")
    launching.add_argument("name")
    launching.add_argument("--service", required=True)
    launching.add_argument("--repo", default=Path.cwd().name)
    launching.add_argument("--memory", default="2GiB")
    launching.add_argument("--days", type=int, default=7)
    launching.add_argument("--replace", action="store_true")
    launching.add_argument("-c", "--config", action="append", default=[], metavar="KEY=VALUE", help="passed to incus")
    for command in ("url", "where", "remove"):
        commands.add_parser(command).add_argument("name")
    commands.choices["url"].add_argument("--service", default="")
    commands.add_parser("list")
    commands.add_parser("tidy")
    args = parser.parse_args()
    pool = Pool()
    if args.command == "launch":
        launch(pool, args)
    elif args.command == "list":
        show(pool)
    elif args.command == "tidy":
        tidy(pool)
    else:
        server, instance = pool.get(args.name)
        if args.command == "url":
            print(pool.url(server, instance, args.service) or f"{args.name} holds no slot")
        elif args.command == "where":
            print(f"{server.remote}:{args.name}")
        else:
            delete(server, args.name)


if __name__ == "__main__":
    main()
