#!/usr/bin/env bash
# The user's part of a development host: mise, the GitHub login, dotfiles, tools and a commit signing key. Needs no root. Run as the
# user, in a terminal: it stops for a login and for a key to be added. Safe to run again, as after the root disk has been replaced.
#   DOTFILES      the private dotfiles repo, <owner>/<repo>
#   DOTFILES_ENV  the mise environments this host loads, such as development,server,debian (hq reference/dotfiles.md)
#   UNATTENDED=1  skip whatever needs a person
set -euo pipefail
umask 022
mise_version=2026.12.18
export PATH="$HOME/.local/bin:$HOME/.local/share/mise/shims:$PATH"
cd "$HOME"
step() { printf '\n== %s\n' "$*"; }

step "mise"
if [ ! -x ~/.local/bin/mise ]; then
  case $(uname -m) in
    x86_64) arch=x64 sha=a893a2fe6f59886986587b6aaa982cd0d7f978eba68b30a5e0959ad564183438 ;;
    aarch64) arch=arm64 sha=e8588cfda7830a6970146e1de6d23dd4d8f5d8ad03c29555df485cec5ab64c67 ;;
    *) echo "no mise checksum here for $(uname -m)" >&2; exit 1 ;;
  esac
  mkdir -p ~/.local/bin; tmp=$(mktemp)
  curl -fsSL -o "$tmp" "https://github.com/jdx/mise/releases/download/v$mise_version/mise-v$mise_version-linux-$arch"
  echo "$sha  $tmp" | sha256sum -c - >/dev/null
  install -m 755 "$tmp" ~/.local/bin/mise; rm "$tmp"
fi
mise --version

step "GitHub login"
if [ -z "${UNATTENDED:-}" ] && ! mise x gh -- gh auth status >/dev/null 2>&1; then
  mise x gh -- gh auth login --hostname github.com --git-protocol https
fi

step "Dotfiles and tools"
# What needs root is skipped: root.sh installs the packages. The dotfiles bring git's settings: until then, git borrows gh's login.
skip=packages,accounts,user,firewall,linux-systemd-units
run=/run/user/$(id -u)
if [ -d "$run" ]; then export XDG_RUNTIME_DIR=$run; else skip=$skip,services; fi  # no systemd in an app container
if [ ! -d ~/.local/state/mise/history/repo.git ]; then
  : "${DOTFILES:?set DOTFILES to the dotfiles repo}" "${DOTFILES_ENV:?set DOTFILES_ENV to this host\'s mise environments}"
  gh_path=$(mise x gh -- which gh)
  GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=credential.https://github.com.helper GIT_CONFIG_VALUE_0="!$gh_path auth git-credential" \
    MISE_ENV=$DOTFILES_ENV mise bootstrap --adopt "$DOTFILES" --take-remote-all --skip "$skip" -y
else
  # The history outlived the files, as when ~/.local is on a volume and the root disk was replaced. mise takes them for deleted, and
  # would publish that to every other host at the next save, so put them back before anything else.
  gone=$(mise dot rollback --to latest --all --dry-run 2>/dev/null | awk '$2 == "write" && $3 == "missing" { print $1 }')
  if [ -n "$gone" ]; then
    while read -r f; do set -- "$@" "$HOME/${f#\~/}"; done <<<"$gone"
    mise dot rollback --to latest -y "$@"
  fi
  mise bootstrap --skip "$skip" -y
fi
mise install -y

if [ -z "${UNATTENDED:-}" ] || [ -f ~/.ssh/git_signing ]; then
  step "Commit signing key"
  if [ ! -f ~/.ssh/git_signing ]; then
    ssh-keygen -q -t ed25519 -N "" -C "$(uname -n) commit signing" -f ~/.ssh/git_signing
    cat ~/.ssh/git_signing.pub
    echo "Add it at https://github.com/settings/ssh/new, and change Key type to SIGNING KEY: the page starts on Authentication Key."
    echo "As an authentication key, commits show as Unverified, and this key could push to every repo."
    read -rp "Press Enter when done. " _
  fi
fi
