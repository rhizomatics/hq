# Set up step-ca

## 1. The authority

Use the `smallstep/step-ca` image, or [install the package](https://smallstep.com/docs/step-ca/installation/), at a pinned version. Keep
the step path on a volume. With the package:

```bash
step ca init --name "<name>" --dns <ca-host> --address :9000 --provisioner admin \
  --password-file <keys password> --provisioner-password-file <another password> --deployment-type standalone
```

- Two different passwords, in [the vault](../mise/usage.md#add-or-change-a-secret), with the CA's address and the root fingerprint it prints.
- Move the root's private key (`secrets/root_ca_key`) offline, encrypted. Day-to-day work needs only the intermediate's.
- Let only your own network reach its port.

## 2. Certificates that renew themselves

Add an ACME provisioner. **The default life is 24 hours**, so a day's outage expires everything. For a small network, 30 days is
kinder, and Caddy still renews well before the end:

```bash
step ca provisioner add acme --type ACME --x509-default-dur=720h --x509-max-dur=720h --ca-config <step path>/config/ca.json
```

Then restart step-ca. If it was set up with remote management, leave out `--ca-config` and sign in as its admin.

## 3. A web server

In Caddy's global options, for every site it serves:

```
{
	acme_ca https://<ca-host>:9000/acme/acme/directory
	acme_ca_root /etc/caddy/root_ca.crt
}
<service>.<domain> {
	reverse_proxy <address>:<port>
}
```

- A site needs no `tls` line. Remove any that names certificate files: those never renew.
- Caddy must resolve and reach the CA. **The CA must resolve each site's name, and reach Caddy on port 80 or 443**, since that's how
  it checks who is asking.
- Put Caddy's data directory on a volume, or it asks for everything again at each rebuild.

## 4. Devices

Install only the **root certificate**, only on devices that need it: `step ca root root_ca.crt --ca-url https://<ca-host>:9000 --fingerprint
<fingerprint>`, then `step certificate install root_ca.crt`. Firefox needs `--firefox` too. Keep a list of the devices: it's
what [removal](remove.md) works from.

## 5. Check it

- `curl --cacert root_ca.crt https://<service>.<domain>/` works, and a browser shows no warning.
- `echo | openssl s_client -connect <service>.<domain>:443 -servername <service>.<domain> 2>/dev/null | openssl x509 -noout -issuer -dates` shows
  your CA and the life you set.
- **It renews.** Look again after two thirds of that life: `notBefore` must have moved. Until you've seen it move, treat the
  certificate as one that will expire.
