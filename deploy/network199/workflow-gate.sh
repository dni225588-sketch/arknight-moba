#!/usr/bin/env bash
# Standalone, read-only release check. Uses only the already-installed Node and
# the exported stdlib checker; it never provisions a runtime or fetches a URL.
set -euo pipefail
fail(){ printf '%s\n' "Workflow gate: $*" >&2; exit 1; }
[[ $# -ge 1 && $# -le 2 ]] || fail 'Usage: workflow-gate.sh GAME_DIR [WORKFLOW_BUNDLE]'
game=${1%/}
[[ "$game" == /* && -n "$game" && "$game" != / && -d "$game" ]] || fail 'An absolute game source directory is required.'
bundle=${2:-"${game%/*}/workflow"}
[[ "$bundle" == /* && -d "$bundle" && ! -L "$bundle" ]] || fail 'The exported workflow bundle is missing or linked.'
node=/opt/ark-moba/runtime-current/bin/node
checker="$bundle/checker.cjs"
[[ -x "$node" ]] || fail 'The existing managed Node runtime is unavailable; no installation was attempted.'
[[ -f "$checker" && -r "$checker" && ! -L "$checker" ]] || fail 'The standalone workflow checker is missing or linked.'
exec "$node" "$checker" deploy-check "--game=$game" "--bundle=$bundle"
