#!/usr/bin/env bash
set -euo pipefail
url=${1:-http://127.0.0.1:8787/api/lobby}
node=/opt/ark-moba/runtime-current/bin/node
for attempt in $(seq 1 60); do
    if curl --fail --silent --show-error --max-time 2 "$url" 2>/dev/null |
        "$node" -e 'let s="";process.stdin.on("data",c=>s+=c);process.stdin.on("end",()=>{try{const j=JSON.parse(s);if(j.publicMode!==true||j.limits?.rooms!==4||j.limits?.spectatorsPerRoom!==4||j.limits?.delaySeconds!==10)process.exit(1);}catch{process.exit(1);}});'; then
        exit 0
    fi
    sleep 1
done
echo "ark-moba readiness failed: public lobby and limits did not become ready" >&2
exit 1
