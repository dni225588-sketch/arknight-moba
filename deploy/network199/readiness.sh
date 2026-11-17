#!/usr/bin/env bash
set -euo pipefail
url=http://127.0.0.1:8787/api/lobby
if (( $# > 0 )); then url=$1; fi
node=/opt/ark-moba/runtime-current/bin/node
config=/etc/ark-moba/server.env
rooms=$(awk -F= '$1=="ARK_MAX_ROOMS" {print $2; exit}' "$config")
spectators=$(awk -F= '$1=="ARK_MAX_SPECTATORS" {print $2; exit}' "$config")
[[ "$rooms" =~ ^[0-9]+$ && "$spectators" =~ ^[0-9]+$ ]] || { echo "Invalid lobby limits" >&2; exit 1; }
for attempt in $(seq 1 60); do
    if curl --fail --silent --show-error --max-time 2 "$url" 2>/dev/null |
        "$node" -e 'let s="";process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>{try{const j=JSON.parse(s);if(j.publicMode!==true||j.limits?.rooms!==Number(process.argv[1])||j.limits?.spectatorsPerRoom!==Number(process.argv[2])||j.limits?.delaySeconds!==10)process.exit(1);}catch{process.exit(1);}});' "$rooms" "$spectators"; then
        exit 0
    fi
    sleep 1
done
echo "ark-moba readiness failed: public lobby and configured limits did not become ready" >&2
exit 1
