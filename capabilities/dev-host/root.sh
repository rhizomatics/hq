#!/usr/bin/env bash
# The part of a development host that needs root: its system packages. Run as root inside the container: root.sh <user>
# The list is the user's own, [bootstrap.packages] in their mise config, so it's kept in one place. The user has no sudo and root has
# no mise: the user's mise only says what's missing, and root installs those names with apt. Safe to run again.
set -euo pipefail
user=${1:?usage: root.sh <user>}
[ "$(id -u)" = 0 ] || { echo "run this as root" >&2; exit 1; }
home=$(getent passwd "$user" | cut -d: -f6)
export DEBIAN_FRONTEND=noninteractive

apt-get update -qq
# What user.sh needs before there is any mise config, and what minimal images leave out
apt-get install -y -qq --no-install-recommends ca-certificates curl git openssh-client procps unzip xz-utils >/dev/null

mise=$home/.local/bin/mise
if [ ! -x "$mise" ] || [ ! -e "$home/.config/mise/config.toml" ]; then
  echo "Base packages are in. Next: user.sh as $user, then this again for the packages in their mise config."
  exit 0
fi

as_user() { runuser -u "$user" -- env -i HOME="$home" USER="$user" PATH="$home/.local/share/mise/shims:$home/.local/bin:/usr/bin:/bin" "$@"; }
missing() {
  (cd "$home" && as_user "$mise" bootstrap packages status --json 2>/dev/null) | as_user "$mise" x jq -- jq -r \
    '.apt.packages // [] | if length == 0 then error("no apt packages in the mise config: is its environment right?") else .[] end
     | select(.desired_state == "present" and .state != "installed") | .package'
}
names=$(missing)
if [ -n "$names" ]; then
  # Names only: nothing the user's config says is run as root
  while read -r n; do [[ $n =~ ^[a-z0-9][a-z0-9.+-]*$ ]] || { echo "not a package name: $n" >&2; exit 1; }; done <<<"$names"
  # shellcheck disable=SC2086  # one word per package
  { echo "Installing:" $names; apt-get install -y -qq $names >/dev/null; }
fi
left=$(missing)
[ -z "$left" ] || { echo "STILL MISSING: ${left//$'\n'/ }" >&2; exit 1; }
echo "Every package in $user's mise config is installed."
