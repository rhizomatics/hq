#!/usr/bin/env bash
# Copy the admin workflows in templates/workflows (callers of the reusable ones, and admin-actionlint.yml), the
# optional shared workflows in
# templates/workflows-optional, zizmor's configuration and, where there's a properdocs site, the shared
# docs hooks and stylesheet in templates/properdocs and its product line's policies page into every rhizomatics repo
# checked out under a root directory (default ~/Projects), and remove the per-repo
# workflows and label files they replace. Only touches working trees; review and commit
# in each repo afterwards.
#
# A repo can opt out of templates with .github/admin-skip: one template file name per line
# (# comments allowed), e.g. admin-dependency-review.yml in a private repo without GitHub
# Advanced Security. Skipped templates are removed from the repo if present.
#
#   admin/sync-admin.sh [--check] [root]
#
# --check reports repos that are out of date and exits non-zero, changing nothing.
set -euo pipefail

here=$(cd "$(dirname "$0")" && pwd) # admin/, which holds templates/
check=false
[[ ${1:-} == --check ]] && { check=true; shift; }
root=${1:-$HOME/Projects}

legacy=(
  .github/workflows/admin-auto-assign.yml
  .github/workflows/auto_assign_issue.yml
  .github/workflows/auto_assign_pr.yml
  .github/workflows/auto-assign.yml
  .github/workflows/labeller.yml
  .github/workflows/dependency-review.yml
  .github/labels.yml
  refresh-deps.sh
)

# "<repo> <line>" for every repo in products.toml, for the policies page each docs site carries
repo_lines=$(python3 - "$here/../products.toml" <<'PY'
import sys, tomllib
with open(sys.argv[1], "rb") as f:
    for slug, product in tomllib.load(f).items():
        for repo in product.get("repos", [slug]):
            print(repo, product["line"])
PY
)

stale=0
# .git is a file in a worktree, so the files and the directories both count
while IFS= read -r gitdir; do
  repo=$(dirname "$gitdir")
  # Forks (a fork of a platform has an org origin too), platform checkouts, retired and throwaway ones are not
  # maintained repos
  [[ /${repo#"$root"/}/ =~ /(clones|forks|platforms|archive|experiments)/ ]] && continue
  url=$(git -C "$repo" remote get-url origin 2>/dev/null || true)
  [[ $url =~ github\.com[:/]rhizomatics/ ]] || continue

  changes=()
  # Space-separated, not an array: macOS ships bash 3.2 (no mapfile, and `set -u` rejects empty arrays).
  skip=
  [[ -f $repo/.github/admin-skip ]] && skip=$(sed -e 's/#.*//' -e 's/[[:space:]]//g' -e '/^$/d' "$repo/.github/admin-skip" | tr '\n' ' ')
  for tpl in "$here"/templates/workflows/*.yml; do
    dest=$repo/.github/workflows/$(basename "$tpl")
    if [[ " $skip " == *" $(basename "$tpl") "* ]]; then
      [[ -e $dest ]] || continue
      changes+=("remove $(basename "$tpl") (admin-skip)")
      $check || rm "$dest"
      continue
    fi
    cmp -s "$tpl" "$dest" && continue
    changes+=("update $(basename "$tpl")")
    $check || { mkdir -p "$(dirname "$dest")"; cp "$tpl" "$dest"; }
  done
  # Optional workflows are kept in step only where the repo already has them: scorecard.yml in public repos
  # with releases, github-release.yml in repos whose release workflow calls it, ha-beta.yml in Home Assistant
  # components. A new repo copies them in once.
  for tpl in "$here"/templates/workflows-optional/*.yml; do
    dest=$repo/.github/workflows/$(basename "$tpl")
    [[ -e $dest ]] || continue
    cmp -s "$tpl" "$dest" && continue
    changes+=("update $(basename "$tpl")")
    $check || cp "$tpl" "$dest"
  done
  # zizmor's shared configuration, read by admin-zizmor.yml's audit
  if [[ " $skip " != *" zizmor.yml "* ]] && ! cmp -s "$here/templates/zizmor.yml" "$repo/.github/zizmor.yml"; then
    changes+=("update .github/zizmor.yml")
    $check || { mkdir -p "$repo/.github"; cp "$here/templates/zizmor.yml" "$repo/.github/zizmor.yml"; }
  fi
  # Shared mise file tasks: uv-managed Python repos get templates/python/tasks, npm repos
  # templates/node/tasks. A task the repo defines in its own mise.toml is left out, since
  # the file task would otherwise shadow it.
  eco=
  if [[ -f $repo/uv.lock ]]; then eco=python
  elif [[ -f $repo/package-lock.json ]]; then eco=node
  fi
  if [[ -n $eco ]]; then
    for tpl in "$here"/templates/$eco/tasks/*; do
      name=$(basename "$tpl")
      dest=$repo/.mise/tasks/$name
      grep -qE "^\[tasks\.\"?$name\"?\]" "$repo/mise.toml" 2>/dev/null && continue
      cmp -s "$tpl" "$dest" && continue
      changes+=("update .mise/tasks/$name")
      $check || { mkdir -p "$(dirname "$dest")"; cp "$tpl" "$dest"; }
    done
  fi
  # Home Assistant components also get templates/hass/tasks: coverage-modules, the Quality Scale's per-module
  # test-coverage check (policies/hass-alignment.md)
  if [[ $eco == python ]] && compgen -G "$repo/custom_components/*/manifest.json" >/dev/null; then
    for tpl in "$here"/templates/hass/tasks/*; do
      name=$(basename "$tpl")
      dest=$repo/.mise/tasks/$name
      grep -qE "^\[tasks\.\"?$name\"?\]" "$repo/mise.toml" 2>/dev/null && continue
      cmp -s "$tpl" "$dest" && continue
      changes+=("update .mise/tasks/$name")
      $check || { mkdir -p "$(dirname "$dest")"; cp -p "$tpl" "$dest"; }
    done
  fi
  # Every repo with an npm lock shares one .npmrc, which holds the release cooldown for npm install/update:
  # Python repos too, where package.json only holds dev tools (supernotify's prettier).
  if [[ -f $repo/package-lock.json ]] && ! cmp -s "$here/templates/node/npmrc" "$repo/.npmrc"; then
    changes+=("update .npmrc")
    $check || cp "$here/templates/node/npmrc" "$repo/.npmrc"
  fi
  # Shared docs site elements (policies/docs_toolchain.md): every properdocs repo gets templates/properdocs at the
  # same paths. Each site wires them into its properdocs.yml itself, as its docs are next edited.
  if [[ -f $repo/properdocs.yml ]]; then
    while IFS= read -r tpl; do
      rel=${tpl#"$here"/templates/properdocs/}
      [[ " $skip " == *" $(basename "$rel") "* ]] && continue
      cmp -s "$tpl" "$repo/$rel" && continue
      changes+=("update $rel")
      $check || { mkdir -p "$(dirname "$repo/$rel")"; cp "$tpl" "$repo/$rel"; }
    done < <(find "$here/templates/properdocs" -type f | sort)
    # The product line's policies page (lines/<line>/policies.md, generated by `mise run line-pages`)
    line=$(awk -v r="$(basename "$repo")" '$1 == r {print $2}' <<<"$repo_lines")
    page=$here/../lines/$line/policies.md
    dest=$repo/docs/developer/policies.md
    if [[ -n $line && -f $page && " $skip " != *" policies.md "* ]] && ! cmp -s "$page" "$dest"; then
      changes+=("update docs/developer/policies.md")
      $check || { mkdir -p "$(dirname "$dest")"; cp "$page" "$dest"; }
    fi
  fi
  # HQ's block at the top of AGENTS.md (lines/<line>/agents.md, generated by `mise run line-pages`;
  # policies/agent_instructions.md), creating the file where there's none. hq and hq-private keep their own, and
  # hq-seed's is the instruction file every new HQ starts from, so it can't name this org.
  name=${url##*/}
  name=${name%.git}
  agents_line=$(awk -v r="$name" '$1 == r {print $2}' <<<"$repo_lines")
  block=$here/../lines/$agents_line/agents.md
  if [[ -n $agents_line && -f $block &&  ! $name =~ ^hq(-private|-seed)?$ && " $skip " != *" AGENTS.md "* ]]; then
    if [[ -L $repo/AGENTS.md ]]; then
      changes+=("AGENTS.md is a link: make it a file, then sync (policies/agent_instructions.md)")
    else
      # The stack's standard commands (lines/commands/<stack>.md) go at the end of the block
      commands=
      [[ -n $eco && -f $here/../lines/commands/$eco.md ]] && commands=$here/../lines/commands/$eco.md
      status=$(python3 - "$block" "$repo/AGENTS.md" "$check" "$commands" <<'PY'
import sys
from pathlib import Path
block, dest, check = Path(sys.argv[1]).read_text(), Path(sys.argv[2]), sys.argv[3] == "true"
begin, end = "<!-- hq:begin -->", "<!-- hq:end -->"
if sys.argv[4]:
    block = block.replace(end, Path(sys.argv[4]).read_text() + "\n" + end, 1)
old = dest.read_text() if dest.exists() else None
if old is None:
    new = block
elif begin in old and end in old:
    head, rest = old.split(begin, 1)
    new = head + block.rstrip("\n") + rest.split(end, 1)[1]
else:
    new = block + "\n" + old
if new != old:
    if not check:
        dest.write_text(new)
    print("create AGENTS.md" if old is None else "update AGENTS.md (hq block)")
PY
)
      [[ -n $status ]] && changes+=("$status")
    fi
  fi
  # The arbitre hook (policies/project_standards.md) is each repo's own .pre-commit-config.yaml, which sync-admin
  # doesn't edit: it says what's left to change by hand, and admin-actionlint.yml above covers CI meanwhile
  if [[ -d $repo/.github/workflows && -f $repo/.pre-commit-config.yaml ]]; then
    if grep -qE '^[^#]*actionlint' "$repo/.pre-commit-config.yaml"; then
      changes+=("by hand: replace the actionlint hook with the local arbitre one (policies/project_standards.md)")
    elif ! grep -qE '^[[:space:]]*-?[[:space:]]*id:[[:space:]]*arbitre[[:space:]]*$' "$repo/.pre-commit-config.yaml"; then
      changes+=("by hand: add the local arbitre hook (policies/project_standards.md)")
    fi
    grep -qE '^"?actionlint"?[[:space:]]*=' "$repo/mise.toml" 2>/dev/null &&
      changes+=("by hand: remove actionlint from mise.toml, arbitre replaces it (policies/project_standards.md)")
    for tool in arbitre shellcheck; do
      # by its short name or its full one ("github:jdx/arbitre")
      grep -qE "^\"?([a-z]+:[^\"]*/)?$tool\"?[[:space:]]*=" "$repo/mise.toml" 2>/dev/null ||
        changes+=("by hand: add $tool to mise.toml (policies/project_standards.md)")
    done
  fi
  for f in "${legacy[@]}"; do
    [[ -e $repo/$f ]] || continue
    changes+=("remove $f")
    $check || rm "$repo/$f"
  done

  if ((${#changes[@]})); then
    stale=1
    echo "${repo#"$root"/}:"
    printf '  %s\n' "${changes[@]}"
  else
    echo "${repo#"$root"/}: up to date"
  fi
done < <(find "$root" -maxdepth 4 -name .git \( -type d -o -type f \) -prune | sort)

if $check && ((stale)); then exit 1; fi
