# Remove Incus

In the order of [Removing one](../README.md#removing-one): save, stop, wait, delete. Remove or move the capabilities that run
on it first: [development hosts](../dev-host/remove.md), [OpenChamber](../openchamber/remove.md).

## 1. Save

- `incus list --all-projects`: agree with the owner what happens to **every** instance, not only HQ's.
- Export instances and custom volumes worth keeping ([how](usage.md#back-up)), and open one export elsewhere to prove it works.
  To move to another Incus server, `incus move` or `incus copy` between remotes instead.

## 2. Stop

`incus stop --all` in each project, with `boot.autostart=false` on each instance. Leave it for a couple of weeks.

## 3. Delete

**Access**, first:

- [ ] Client certificates: `incus config trust list`, then `incus config trust remove <fingerprint>`
- [ ] The network listener: `incus config unset core.https_address`
- [ ] Secrets that hold its address or a client key

**On the server:**

- [ ] Each project: `incus project delete <project> --force`. It takes everything inside, so read the list first
- [ ] What's left in `default`: instances, volumes, images, networks, then the storage pool
- [ ] The package, its package source, and `/var/lib/incus`
- [ ] The disk or partition the pool used, wiped if the machine is being passed on
- [ ] Firewall rules, DNS names and backup jobs

**On clients:**

- [ ] `incus remote remove <name>`, and `~/.config/incus` if no other server is used

## 4. Check

- Port 8443 no longer answers, and the bridge is gone from `ip link`.
- No script, task or timer still calls `incus`: search the dotfiles and both HQ repos.
