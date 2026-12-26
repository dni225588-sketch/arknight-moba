#!/usr/bin/env bash
# Legacy limits/template: retained for history, not the recommended release entry.
# Debian 12; the same standalone workflow gate is mandatory before installation.
set -euo pipefail
umask 027
ROOT=/opt/ark-moba
TX_BASE=/var/lib/ark-moba-deploy
TX_ACTIVE=0
TX_DIR=''
TX_GAME_ACTIVE=0
TX_GAME_ENABLED=0
TX_NGINX_ACTIVE=0
TX_NGINX_ENABLED=0
TX_GAME_TOUCHED=0
TX_WEB_TOUCHED=0
TX_PATHS=(/etc/systemd/system/ark-moba.service /etc/ark-moba/server.env
    /etc/nginx/snippets/ark-moba-proxy.conf /etc/logrotate.d/ark-moba
    /etc/systemd/journald@ark-moba.conf.d/limits.conf
    /etc/nginx/sites-available/ark-moba.conf /etc/nginx/sites-enabled/ark-moba.conf
    /etc/nginx/sites-enabled/default /etc/nginx/sites-available/default.ark-moba-before
    /opt/ark-moba/current /opt/ark-moba/previous /opt/ark-moba/runtime-current
    /opt/ark-moba/deploy/deploy.sh /opt/ark-moba/deploy/readiness.sh /opt/ark-moba/deploy/workflow-gate.sh)
SELF=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)
# The historical cloud199 entry reuses the reviewed network199 checker.
WORKFLOW_GATE_HELPER="$SELF/workflow-gate.sh"
[[ -r "$WORKFLOW_GATE_HELPER" ]] || WORKFLOW_GATE_HELPER="$SELF/../network199/workflow-gate.sh"
ACTION=${1:-help}
[[ $# -gt 0 ]] && shift
die(){ printf '%s\n' "ERROR: $*" >&2; exit 1; }
say(){ printf '%s\n' "$*"; }
need_root(){ [[ $(id -u) -eq 0 ]] || die 'Run as root (Node itself runs as ark-moba).'; }
need_commands(){ for cmd in "$@"; do command -v "$cmd" >/dev/null || die "Missing dependency: $cmd"; done; }
valid_version(){ [[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+([.-][A-Za-z0-9]+)*$ ]] || die 'Invalid release version'; }
backend_is_loopback_only(){ [[ -n "$1" ]] && awk 'NF && $4!="127.0.0.1:8787"{bad=1}END{exit bad?1:0}' <<< "$1"; }
begin_transaction(){
    [[ "$TX_ACTIVE" -eq 0 ]] || return 0
    local file
    install -d -o root -g root -m 0700 "$TX_BASE"
    TX_DIR=$(mktemp -d "$TX_BASE/transaction.XXXXXXXX")
    chmod 0700 "$TX_DIR"
    : > "$TX_DIR/paths"
    for file in "${TX_PATHS[@]}";do
        [[ ! -d "$file" || -L "$file" ]] || die "Expected a file or symlink, found directory: $file"
        if [[ -e "$file" || -L "$file" ]];then
            mkdir -p -- "$TX_DIR/files$(dirname "$file")"
            cp -a -- "$file" "$TX_DIR/files$file"
            printf 'present\t%s\n' "$file" >> "$TX_DIR/paths"
        else printf 'absent\t%s\n' "$file" >> "$TX_DIR/paths";fi
    done
    TX_GAME_ACTIVE=0;TX_GAME_ENABLED=0;TX_NGINX_ACTIVE=0;TX_NGINX_ENABLED=0
    if systemctl is-active --quiet ark-moba.service;then TX_GAME_ACTIVE=1;fi
    if systemctl is-enabled --quiet ark-moba.service;then TX_GAME_ENABLED=1;fi
    if systemctl is-active --quiet nginx.service;then TX_NGINX_ACTIVE=1;fi
    if systemctl is-enabled --quiet nginx.service;then TX_NGINX_ENABLED=1;fi
    TX_GAME_TOUCHED=0;TX_WEB_TOUCHED=0
    printf 'gameActive=%s nginxActive=%s\n' "$TX_GAME_ACTIVE" "$TX_NGINX_ACTIVE" > "$TX_DIR/services"
    TX_ACTIVE=1
}
rollback_transaction(){
    [[ "$TX_ACTIVE" -eq 1 ]] || return 0
    TX_ACTIVE=0
    set +e
    local state file failed=0
    say "Restoring owned deployment files from $TX_DIR"
    # Stop only the application being deployed. Existing nginx keeps serving
    # its old loaded config while its on-disk configuration is restored.
    if [[ "$TX_GAME_TOUCHED" -eq 1 ]];then systemctl stop ark-moba.service >/dev/null 2>&1;fi
    while IFS=$'\t' read -r state file;do
        [[ -n "$file" ]] || continue
        rm -f -- "$file" || failed=1
        if [[ "$state" == present ]];then
            mkdir -p -- "$(dirname "$file")"
            cp -a -- "$TX_DIR/files$file" "$file" || failed=1
        fi
    done < "$TX_DIR/paths"
    rm -f -- "$ROOT/current.next"
    systemctl daemon-reload
    if [[ "$TX_GAME_ENABLED" -eq 1 ]];then systemctl enable ark-moba.service >/dev/null 2>&1;else systemctl disable ark-moba.service >/dev/null 2>&1;fi
    if [[ "$TX_GAME_ACTIVE" -eq 1 && "$TX_GAME_TOUCHED" -eq 1 ]];then systemctl restart ark-moba.service || failed=1;fi
    if [[ "$TX_NGINX_ENABLED" -eq 1 ]];then systemctl enable nginx.service >/dev/null 2>&1;else systemctl disable nginx.service >/dev/null 2>&1;fi
    if [[ "$TX_NGINX_ACTIVE" -eq 1 && "$TX_WEB_TOUCHED" -eq 1 ]];then
        if nginx -t;then systemctl reload-or-restart nginx.service || failed=1;else failed=1;fi
    elif [[ "$TX_NGINX_ACTIVE" -eq 0 && "$TX_WEB_TOUCHED" -eq 1 ]] && systemctl is-active --quiet nginx.service;then
        # This transaction started nginx; preflight ruled out an unrelated site.
        systemctl stop nginx.service || failed=1
    fi
    [[ "$failed" -eq 0 ]] || say "Some rollback commands failed. Original files remain in $TX_DIR for manual recovery."
    say 'Rollback does not delete any release or shared game data.'
    return 0
}
on_exit(){ local code=$1;if [[ "$code" -ne 0 && "$TX_ACTIVE" -eq 1 ]];then rollback_transaction;fi; }
trap 'on_exit $?' EXIT
packaged_default_digest_matches(){
    local file=$1 expected actual
    expected=$(dpkg-query -W -f='${Conffiles}\n' nginx-common 2>/dev/null | awk '$1=="/etc/nginx/sites-available/default"{print $2}')
    actual=$(md5sum "$file" | awk '{print $1}')
    [[ -n "$expected" && "$expected" == "$actual" ]]
}
pristine_default(){
    [[ -L /etc/nginx/sites-enabled/default ]] || return 1
    [[ $(readlink -f /etc/nginx/sites-enabled/default) == /etc/nginx/sites-available/default ]] || return 1
    packaged_default_digest_matches /etc/nginx/sites-available/default || return 1
    local other
    other=$(find /etc/nginx/sites-enabled -mindepth 1 -maxdepth 1 ! -name default ! -name ark-moba.conf -print -quit)
    [[ -z "$other" ]]
}
preflight(){
    need_root; need_commands ss systemctl readlink awk find sha256sum
    # An unrelated web/8787 listener is a hard stop; never stop it or flush rules.
    local web443 web80 backend
    web443=$(ss -H -ltnp '( sport = :443 )')
    web80=$(ss -H -ltnp '( sport = :80 )')
    backend=$(ss -H -ltnp '( sport = :8787 )')
    [[ ! -e "$ROOT/current" || -L "$ROOT/current" ]] || die 'The current deployment path is not a managed symlink.'
    if [[ ! -e /etc/nginx/sites-available/ark-moba.conf ]];then
        if [[ -d /etc/nginx/sites-enabled ]];then
            [[ -z $(find /etc/nginx/sites-enabled -mindepth 1 -maxdepth 1 ! -name default -print -quit) ]] || die 'An unrelated enabled nginx site exists; review coexistence first.'
        fi
        if [[ -d /etc/nginx/conf.d ]];then
            [[ -z $(find /etc/nginx/conf.d -maxdepth 1 -type f -name '*.conf' -print -quit) ]] || die 'An existing nginx conf.d site needs review before first deployment.'
        fi
        if [[ -e /etc/nginx/sites-enabled/default || -L /etc/nginx/sites-enabled/default ]];then pristine_default || die 'The default nginx site was changed; it will not be overwritten.';fi
    fi
    if [[ -e /etc/nginx/sites-available/ark-moba.conf ]];then grep -q 'Managed by /opt/ark-moba/deploy/deploy.sh' /etc/nginx/sites-available/ark-moba.conf || die 'An unowned ark-moba nginx file already exists.';fi
    if [[ -e /etc/systemd/system/ark-moba.service ]];then grep -q 'Description=Arknight MOBA authoritative lobby' /etc/systemd/system/ark-moba.service || die 'An unowned ark-moba systemd unit already exists.';fi
    if id ark-moba >/dev/null 2>&1;then
        local account uid home shell
        account=$(getent passwd ark-moba);IFS=: read -r _ _ uid _ _ home shell <<< "$account"
        [[ "$uid" -gt 0 && "$uid" -lt 1000 && "$home" == /var/lib/ark-moba && "$shell" == /usr/sbin/nologin ]] || die 'An existing ark-moba account is not the dedicated service user; review before reuse.'
    fi
    [[ -z "$web443" ]] || die "Port 443 already belongs to another service. Inspect first: $web443"
    if [[ -n "$web80" ]]; then
        if [[ -L /etc/nginx/sites-enabled/ark-moba.conf ]] && [[ $(readlink -f /etc/nginx/sites-enabled/ark-moba.conf) == /etc/nginx/sites-available/ark-moba.conf ]] && grep -q 'Managed by /opt/ark-moba/deploy/deploy.sh' /etc/nginx/sites-available/ark-moba.conf; then
            [[ "$web80" == *nginx* ]] || die 'Port 80 is not nginx; do not touch another service.'
        elif [[ "$web80" == *nginx* ]] && pristine_default; then
            say 'Only the unmodified Debian nginx welcome site occupies 80; its symlink will be retained as default.ark-moba-before.'
        else die "Port 80 is occupied by an existing service/site. No change made: $web80"; fi
    fi
    if [[ -n "$backend" ]]; then
        systemctl is-active --quiet ark-moba.service || die "Unowned port 8787 listener: $backend"
        backend_is_loopback_only "$backend" || die 'Existing backend has a non-loopback listener; resolve its bind before deployment.'
    fi
    say 'Preflight passed: no unrelated 80/443/8787 service will be changed.'
}
install_deps(){
    need_root
    # Minimal Debian images can lack ss. Install the diagnostic-only package
    # first; no nginx package/service is changed until ports are inspected.
    if ! command -v ss >/dev/null;then apt-get update;DEBIAN_FRONTEND=noninteractive apt-get install -y --no-upgrade iproute2;fi
    # nginx is installed only after an initial no-business port check.
    preflight
    apt-get update
    DEBIAN_FRONTEND=noninteractive apt-get install -y --no-upgrade nginx ca-certificates curl xz-utils rsync logrotate
    # Package installation can start its pristine welcome site. Check again
    # before any application setup; never assume an existing site is disposable.
    preflight
}
install_node(){
    need_root; need_commands curl tar sha256sum
    local arch filename temp version
    case $(uname -m) in x86_64) arch=x64;; aarch64|arm64) arch=arm64;; *) die 'Unsupported Node binary architecture';; esac
    temp=$(mktemp -d /tmp/ark-node22.XXXXXX)
    curl --proto '=https' --tlsv1.2 --fail --silent --show-error --location https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt -o "$temp/SHASUMS256.txt"
    filename=$(awk -v arch="$arch" '$2 ~ "^node-v22\\.[0-9]+\\.[0-9]+-linux-"arch"\\.tar\\.xz$" {print $2}' "$temp/SHASUMS256.txt")
    [[ "$filename" =~ ^node-v22\.[0-9]+\.[0-9]+-linux-(x64|arm64)\.tar\.xz$ ]] || die 'Unexpected official Node 22 manifest'
    curl --proto '=https' --tlsv1.2 --fail --silent --show-error --location "https://nodejs.org/dist/latest-v22.x/$filename" -o "$temp/$filename"
    (cd "$temp"; awk -v name="$filename" '$2==name{print}' SHASUMS256.txt | sha256sum --check --strict -)
    install -d -o root -g root -m 0755 "$ROOT/runtime"
    version=${filename%.tar.xz}
    if [[ ! -d "$ROOT/runtime/$version" ]]; then tar --no-same-owner -xJf "$temp/$filename" -C "$ROOT/runtime"; fi
    "$ROOT/runtime/$version/bin/node" --version | grep -Eq '^v22\.' || die 'Installed binary is not Node 22'
    ln -sfn "runtime/$version" "$ROOT/runtime-current"
    say "Official Node installed, manifest SHA-256 verified: $version"
    rm -rf -- "$temp"
}
select_node(){
    local binary home
    if [[ -x "$ROOT/runtime-current/bin/node" ]] && "$ROOT/runtime-current/bin/node" --version | grep -Eq '^v22\.'; then return; fi
    binary=$(command -v node || true)
    [[ -n "$binary" ]] || die 'Node 22 absent. Run deploy.sh install-node22 first.'
    binary=$(readlink -f "$binary")
    "$binary" --version | grep -Eq '^v22\.' || die 'Existing Node is not 22.x; run deploy.sh install-node22.'
    case "$binary" in /root/*|/home/*) die 'Service cannot depend on a private user Node installation; install official Node 22.';; esac
    [[ $(basename "$(dirname "$binary")") == bin ]] || die 'Use a Node distribution with bin/node'
    home=$(dirname "$(dirname "$binary")")
    install -d -o root -g root -m 0755 "$ROOT"
    ln -sfn "$home" "$ROOT/runtime-current"
}
assert_bind(){
    local sockets
    sockets=$(ss -H -ltnp '( sport = :8787 )')
    backend_is_loopback_only "$sockets" || die 'Backend must listen only on 127.0.0.1:8787; refusing successful deployment'
}
set_current(){
    local target=$1
    [[ "$target" == "$ROOT/releases/"* && -d "$target" ]] || die 'Release target escapes release directory'
    ln -s "${target#"$ROOT/"}" "$ROOT/current.next"
    mv -Tf "$ROOT/current.next" "$ROOT/current"
}
switch_release(){
    local version=$1 target old='' own_transaction=0
    valid_version "$version";target="$ROOT/releases/$version"
    [[ -r "$target/lan-server.cjs" ]] || die "Release missing: $version"
    [[ ! -e "$ROOT/current.next" && ! -L "$ROOT/current.next" ]] || die 'An incomplete current.next exists; inspect before changing it.'
    if [[ -L "$ROOT/current" ]]; then old=$(readlink -f "$ROOT/current");[[ "$old" == "$ROOT/releases/"* ]] || die 'Unexpected current symlink';fi
    if [[ "$TX_ACTIVE" -eq 0 ]];then begin_transaction;own_transaction=1;fi
    set_current "$target"
    TX_GAME_TOUCHED=1
    systemctl restart ark-moba.service
    "$ROOT/deploy/readiness.sh" http://127.0.0.1:8787/api/lobby
    assert_bind
    if [[ -n "$old" && "$old" != "$target" ]]; then ln -sfn "${old#"$ROOT/"}" "$ROOT/previous";fi
    if [[ "$own_transaction" -eq 1 ]];then TX_ACTIVE=0;fi
    say "Backend ready: $version"
}
install_release(){
    local source=${1:?game source directory required} version=${2:-1.9.9} stage target bundle
    source=$(readlink -f -- "$source")
    bundle=${3:-"${source%/*}/workflow"}
    [[ -r "$WORKFLOW_GATE_HELPER" ]] || die 'Standalone workflow gate helper is missing; installation is not permitted.'
    bash "$WORKFLOW_GATE_HELPER" "$source" "$bundle"
    valid_version "$version";preflight;need_commands curl nginx rsync logrotate runuser
    for name in lan-server.cjs lan-core.cjs lan-config.json moba_single.html assets-manifest.json;do [[ -r "$source/$name" ]] || die "Missing release input $name";done
    [[ -d "$source/assets" ]] || die 'Missing assets directory'
    grep -Fq "server.listen(port,process.env.ARK_BIND_HOST||'0.0.0.0'," "$source/lan-server.cjs" || die 'The reviewed ARK_BIND_HOST listen expression must be installed before deployment.'
    grep -q 'PUBLIC_LOBBY199_BEGIN' "$source/lan-server.cjs" || die 'Public lobby backend patch missing'
    target="$ROOT/releases/$version";[[ ! -e "$target" ]] || die 'Release already exists; use switch VERSION, or upload a new version.'
    begin_transaction
    install -d -o root -g root -m 0755 "$ROOT" "$ROOT/releases"
    select_node
    if ! id ark-moba >/dev/null 2>&1;then useradd --system --user-group --home-dir /var/lib/ark-moba --shell /usr/sbin/nologin ark-moba;fi
    install -d -o ark-moba -g ark-moba -m 0700 /var/lib/ark-moba
    for dir in replays balance ui maps;do install -d -o ark-moba -g ark-moba -m 0700 "/var/lib/ark-moba/$dir";done
    install -d -o ark-moba -g ark-moba -m 0750 /var/log/ark-moba
    touch /var/log/ark-moba/application.log;chown ark-moba:ark-moba /var/log/ark-moba/application.log;chmod 0600 /var/log/ark-moba/application.log
    install -d -o root -g ark-moba -m 0750 /etc/ark-moba
    install -d -o root -g root -m 0755 "$ROOT/deploy" /etc/systemd/journald@ark-moba.conf.d
    # snippets is shared with any other nginx sites; preserve an existing
    # directory's ownership and mode instead of chmod/chown on a common path.
    if [[ ! -d /etc/nginx/snippets ]];then install -d -o root -g root -m 0755 /etc/nginx/snippets;fi
    for name in readiness.sh deploy.sh;do if [[ ! "$SELF/$name" -ef "$ROOT/deploy/$name" ]];then install -o root -g root -m 0755 "$SELF/$name" "$ROOT/deploy/$name";fi;done
    if [[ ! "$WORKFLOW_GATE_HELPER" -ef "$ROOT/deploy/workflow-gate.sh" ]];then install -o root -g root -m 0755 "$WORKFLOW_GATE_HELPER" "$ROOT/deploy/workflow-gate.sh";fi
    install -o root -g root -m 0644 "$SELF/ark-moba.service" /etc/systemd/system/ark-moba.service
    install -o root -g ark-moba -m 0640 "$SELF/server.env" /etc/ark-moba/server.env
    install -o root -g root -m 0644 "$SELF/nginx-proxy.conf" /etc/nginx/snippets/ark-moba-proxy.conf
    install -o root -g root -m 0644 "$SELF/ark-moba.logrotate" /etc/logrotate.d/ark-moba
    install -o root -g root -m 0644 "$SELF/journald-limits.conf" /etc/systemd/journald@ark-moba.conf.d/limits.conf
    stage="$ROOT/releases/.incoming-$version-$$";mkdir -m 0755 "$stage"
    rsync -a --safe-links --exclude='.git' --exclude='.env' --exclude='*.log' --chmod=D755,F644 --chown=root:root "$source/" "$stage/"
    "$ROOT/runtime-current/bin/node" --check "$stage/lan-server.cjs"
    "$ROOT/runtime-current/bin/node" --check "$stage/lan-core.cjs"
    "$ROOT/runtime-current/bin/node" -e 'const fs=require("fs"),p=process.argv[1];JSON.parse(fs.readFileSync(p+"/lan-config.json"));JSON.parse(fs.readFileSync(p+"/assets-manifest.json"));' "$stage"
    (cd "$stage";find . -type f ! -name RELEASE_SHA256SUMS -print0 | sort -z | xargs -0 sha256sum > RELEASE_SHA256SUMS)
    mv -- "$stage" "$target"
    install -o root -g root -m 0644 "$SELF/nginx-ark-moba.conf" /etc/nginx/sites-available/ark-moba.conf
    ln -sfn /etc/nginx/sites-available/ark-moba.conf /etc/nginx/sites-enabled/ark-moba.conf
    if pristine_default;then [[ ! -e /etc/nginx/sites-available/default.ark-moba-before && ! -L /etc/nginx/sites-available/default.ark-moba-before ]] || die 'The previous default backup already exists; inspect before changing it.';mv /etc/nginx/sites-enabled/default /etc/nginx/sites-available/default.ark-moba-before;fi
    nginx -t
    systemctl daemon-reload
    systemd-analyze verify /etc/systemd/system/ark-moba.service
    systemctl enable ark-moba.service
    switch_release "$version"
    systemctl enable nginx.service
    TX_WEB_TOUCHED=1
    systemctl reload-or-restart nginx.service
    "$ROOT/deploy/readiness.sh" http://127.0.0.1/healthz
    assert_bind
    TX_ACTIVE=0
    say "Deployed $version. Public entry: http://152.175.241.151/ . No DNS or TLS was assumed."
}
case "$ACTION" in
    preflight) preflight;;
    install-deps) install_deps;;
    install-node22) install_node;;
    install) need_root;install_release "$@";;
    switch) need_root;[[ $# -eq 1 ]] || die 'Usage: deploy.sh switch VERSION';preflight;switch_release "$1";;
    rollback) need_root;preflight;target=$(readlink -f "$ROOT/previous" 2>/dev/null || true);[[ "$target" == "$ROOT/releases/"* ]] || die 'No previous release recorded';switch_release "$(basename "$target")";;
    *) say 'Usage: deploy.sh preflight | install-deps | install-node22 | install GAME_DIR [VERSION] [WORKFLOW_BUNDLE] | switch VERSION | rollback';;
esac
