#!/usr/bin/env bash
printf '%s\n' 'RETIRED_HISTORICAL_DEPLOYMENT: This frozen 2.0.1 deployment wrapper is disabled; use the current workflow deployment capsule and shared installer.' >&2
exit 1
set -euo pipefail
BASE=/root/ark-release201-20261111-a6ed
NODE=/opt/ark-moba/runtime-current/bin/node
[[ $(readlink -f /opt/ark-moba/current) == /opt/ark-moba/releases/2.0.0 ]]
[[ ! -e /opt/ark-moba/releases/2.0.1 ]]
"$NODE" "$BASE/verify-files.cjs" "$BASE/game" "$BASE/source-files.json"
"$NODE" -e 'fetch("http://127.0.0.1:8787/api/lobby").then(r=>r.json()).then(j=>{require("assert/strict").equal(j.rooms.length,0,"Do not interrupt existing rooms");require("assert/strict").equal(j.stats.onlinePlayers,0);console.log(JSON.stringify({noRoomsBeforeDeployment:true,stats:j.stats}));}).catch(e=>{console.error(e.message);process.exitCode=1;})'
bash "$BASE/deploy/network199/deploy.sh" install "$BASE/game" 2.0.1
"$NODE" "$BASE/verify-files.cjs" /opt/ark-moba/releases/2.0.1 "$BASE/source-files.json"
printf 'CURRENT='
readlink -f /opt/ark-moba/current
printf 'PREVIOUS='
readlink -f /opt/ark-moba/previous
curl -fsS http://127.0.0.1/healthz
printf '\n'
