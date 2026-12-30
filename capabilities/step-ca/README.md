---
title: step-ca
summary: A certificate authority of your own, so private services get HTTPS certificates that renew themselves
status: active
checked: 2026-12-30, step-ca 0.31.0 with Caddy 2.11.9 on one Linux machine - set up, issued, renewed unprompted, and OpenChamber served through it. Running it on Incus, installing the root on devices, and removal weren't tested
---

# step-ca

[step-ca](https://smallstep.com/docs/step-ca/) issues certificates for names only your own network knows. A web server such as
Caddy asks it for them over ACME, the protocol Let's Encrypt uses, and renews them by itself.

**Choose it when** services are private, and the devices that use them are few enough to install a root certificate on.
**Don't** when guests, or phones you don't manage, need the service: a public certificate by DNS challenge is trusted everywhere.
OpenChamber's own [relay](../openchamber/setup.md#3-https-then-devices) needs neither.

- **Needs:** somewhere always on, such as an [Incus](../incus/README.md) container, and names that resolve on your network.
- **Data:** its keys, configuration and database, in the step path (`step path` prints it; the Docker image uses its home directory).
- **Risk:** a device that trusts the root trusts it for **every** site. Whoever has the CA's keys can impersonate any of them to
  that device.
- **Next:** [setup](setup.md), [usage](usage.md), [remove](remove.md)
