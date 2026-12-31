#!/usr/bin/env bash
# Makes a running container a development host, or brings one back after its root disk was replaced (incus rebuild, a new image).
# Run it where `incus` reaches the container, in a terminal:  [PROJECT=<project>] provision.sh [<remote>:]<container> <user>
# DOTFILES, DOTFILES_ENV and UNATTENDED go to user.sh, which explains them. The user must exist, own their home, and needs no sudo.
set -euo pipefail
cd "$(dirname "$0")"
c=${1:?usage: provision.sh [<remote>:]<container> <user>} user=${2:?which user?}
incus=(incus); [ -z "${PROJECT:-}" ] || incus+=(--project "$PROJECT")

# A push keeps the pusher's uid, often the same number as the container's user, who could then change what root runs. So root owns both
# the directory and the files, and whatever was there before goes.
"${incus[@]}" exec "$c" -- sh -c 'rm -rf /opt/dev-host && mkdir -m 755 /opt/dev-host' </dev/null
for f in root.sh user.sh; do "${incus[@]}" file push "$f" "$c/opt/dev-host/$f" --uid 0 --gid 0 --mode 755 </dev/null; done
home=$("${incus[@]}" exec "$c" -- getent passwd "$user" </dev/null | cut -d: -f6)
[ -n "$home" ] || { echo "$c has no user $user" >&2; exit 1; }

"${incus[@]}" exec "$c" -- /opt/dev-host/root.sh "$user" </dev/null
"${incus[@]}" exec "$c" -- runuser -u "$user" -- env -i HOME="$home" USER="$user" TERM="${TERM:-dumb}" PATH=/usr/local/bin:/usr/bin:/bin \
  DOTFILES="${DOTFILES:-}" DOTFILES_ENV="${DOTFILES_ENV:-}" UNATTENDED="${UNATTENDED:-}" /opt/dev-host/user.sh
"${incus[@]}" exec "$c" -- /opt/dev-host/root.sh "$user" </dev/null   # now with the packages in the user's mise config
