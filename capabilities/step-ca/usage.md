# Use step-ca

## Every day

| To | Do |
|---|---|
| Serve another site | give its name an address, add its block to Caddy, reload |
| Certify something that can't use ACME | `step ca certificate <name> <crt> <key>`, **and** `step ca renew --daemon <crt> <key>` running beside it |
| See when a certificate ends | the `openssl` line in [setup](setup.md#5-check-it) |
| Stop one being renewed | `step ca revoke --cert <crt> --key <key>`. It stays valid until it ends |

A certificate issued by hand with nothing to renew it is an outage with a date on it. Use ACME wherever the server can.

## Back up

The whole step path, encrypted, and the passwords apart from it. With the root's key and password you can make a new intermediate and no
device notices. Without them, every device needs a new root.

## Upgrade

Snapshot or back up first, change the pinned version, then ask for a new certificate to check that it still issues.

## Traps

| Symptom | Cause | Fix |
|---|---|---|
| A site that worked expires a day later | issued by hand, with the 24 hour default | move it to ACME |
| `tlsv1 alert internal error` | Caddy has no certificate for that name: none issued yet, or you connected by address | use the name, then read Caddy's log |
| `404 page not found` from the ACME directory, with the provisioner listed | no database, so ACME is off. The log says so only at start | [add one](setup.md#2-certificates-that-renew-themselves) |
| Caddy retries for ever | the CA can't resolve the name, or can't reach ports 80 and 443 | test both from the CA's own container |
| On Incus, the host's own name never gets a certificate | Incus's DNS also answers from the host's `/etc/hosts`, where the host's name is often `127.0.1.1`, so the CA checks itself | in the CA container's `/etc/hosts`, give each site's name the web server's address |
| `unable to get local issuer certificate` | that device doesn't have the root | [Devices](setup.md#4-devices). Never turn checking off |
| All certificates end together | the CA was down for longer than they last | longer life, and a check that it's up |
