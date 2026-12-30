# Remove step-ca

In the order of [Removing one](../README.md#removing-one): save, stop, wait, delete.

## 1. Save

- List every site and service with one of its certificates (each web server's config, and step-ca's log), and give each another
  source first, such as a public certificate.
- If anything might need the CA back, its step path, encrypted.

## 2. Stop

Stop the service, and leave it for longer than the longest certificate lasts. Anything forgotten will expire and show itself.

## 3. Delete

- [ ] **The root certificate, from every device's trust store**: `step certificate uninstall root_ca.crt`, or the device's own settings.
      A trusted root with a forgotten key is the real risk here
- [ ] The root copied into containers and web servers' config
- [ ] The CA's private keys, on the server, offline and in backups
- [ ] Its passwords, address and fingerprint in the vault, and tasks that use them
- [ ] Its container, volume, DNS name and firewall rules

## 4. Check

- No device lists the root as trusted.
- Every site from the first step still opens without a warning.
