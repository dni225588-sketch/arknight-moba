"""Independently check a signed BOSS-234 preview APK. Does not build, install or deliver it."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
HISTORY = ROOT / 'docs/releases/2.0.9-preview.json'
HISTORY_SHA = '8c0bf5bf9a8911f7d2a33c06f1152125e5d8fd1dc826b685d00eaa7530f8d2b3'
APP = 'cn.prts.arknightmoba.hexpreview'
VERSION = '2.1.1'
NATIVE = VERSION + '-preview'
CODE = 2010100
OMIT = {'lan-server.cjs', 'lan-core.cjs', 'lan-config.json', 'PRTS地图编辑器.html', '地图工作室说明.txt'}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()


def same(row, **fields):
    for key, value in fields.items():
        require(key in row and row[key] == value and type(row[key]) is type(value),
                f'{key} mismatch, expected {value!r}')


def run(*args):
    return subprocess.run(args, check=True, stdout=subprocess.PIPE).stdout.decode('utf8', errors='replace')


def verify_identity(apk, sdk, java, old):
    tools = sdk / 'build-tools/35.0.0'
    run(tools / 'zipalign.exe', '-c', '4', apk)
    signature = run(java, '-jar', tools / 'lib/apksigner.jar', 'verify', '--print-certs', apk)
    certs = re.findall(r'Signer #\d+ certificate SHA-256 digest: ([a-fA-F0-9]{64})', signature)
    require(len(certs) == 1 and certs[0].lower() == old['signerSHA256'], 'Unexpected preview signer')
    aapt = tools / 'aapt2.exe'
    badge = run(aapt, 'dump', 'badging', apk)
    package = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'", badge)
    require(package and package.groups() == (APP, str(CODE), NATIVE), 'Bad APK package or version')
    require("launchable-activity: name='cn.prts.arknightmoba.MainActivity'" in badge, 'Wrong launch activity')
    xml = run(aapt, 'dump', 'xmltree', apk, '--file', 'AndroidManifest.xml')
    require(re.search(r'android:debuggable[^\n]*=false', xml), 'AndroidManifest must disable debugging')
    return certs[0].lower()


def verify_payload(apk, game, files, snapshot, native):
    manifest_name = 'assets-manifest.json'
    manifest = read(game / manifest_name)
    shell = native / 'app/src/main/assets/shell'
    shell_names = {'assets/shell/' + f.name: f for f in shell.iterdir() if f.is_file()}
    expected = set(files) - OMIT
    require(set(snapshot['files']) == expected == {'assets/' + k for k in manifest} |
            {manifest_name, 'editor-map.js', 'moba_single.html'}, 'Manifest and file inventory disagree')
    require('assets/' + snapshot['runtime'] in expected, 'Runtime not listed')
    counts = {'stored': 0, 'deflated': 0}
    with zipfile.ZipFile(apk) as z:
        names = set(z.namelist())
        require(len(names) == len(z.infolist()), 'Duplicate APK member')
        require({'AndroidManifest.xml', 'classes.dex', 'res/mipmap/ic_launcher_preview.xml',
                 'resources.arsc'} <= names, 'Missing Android files')
        require(z.getinfo('resources.arsc').compress_type == zipfile.ZIP_STORED, 'Compressed resource table')
        require({n for n in names if n.startswith('assets/')} ==
                {'assets/game/' + n for n in expected} | set(shell_names), 'Unexpected APK asset list')
        for entry in z.infolist():
            path = entry.filename
            require(path == entry.orig_filename and '\\' not in path and ':' not in path
                    and all(p not in ('', '.', '..') for p in path.split('/')), 'Unsafe ZIP entry: ' + path)
            require(not re.search(r'(?:\.(?:jks|keystore|pem|key|p12|pfx)|(?:^|/)signing\.json)$', path, re.I),
                    'Signing material in APK')
            require(not entry.flag_bits & 1 and entry.compress_type in (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED),
                    'Encrypted or unsupported compression: ' + path)
            counts['stored' if entry.compress_type == zipfile.ZIP_STORED else 'deflated'] += 1
            data = z.read(entry)  # Full read also validates each member's CRC.
            if path in shell_names:
                require(data == shell_names[path].read_bytes(), 'Changed shell: ' + path)
                if path == 'assets/shell/index.html':
                    require(NATIVE.encode() in data, 'Wrong preview shell version')
            if path.startswith('assets/game/'):
                name = path[len('assets/game/'):]
                check = {'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)}
                require(check == snapshot['files'][name], 'APK differs from snapshot: ' + name)
                if name == manifest_name:
                    require(json.loads(data) == manifest, 'Game manifest contents changed')
                    manifest_sha = check['sha256']
                else:
                    require(check == files[name], 'APK differs from frozen source: ' + name)
                    if name.startswith('assets/'):
                        require(manifest[name[7:]]['bytes'] == len(data), 'Bad manifest length: ' + name)
    return dict(packagedGameFiles=len(expected), exactByteFiles=len(expected) - 1,
                manifestSemanticallyIdentical=True, packagedManifestSHA256=manifest_sha,
                omittedRootFiles=sorted(OMIT), compression=counts, shellFiles=len(shell_names))


def verify(tag, sdk, java):
    require(re.fullmatch(r'b\d+', tag), 'Expected a build tag such as b12')
    candidate_path = ROOT / f'.local/duke234/{tag}.json'
    candidate = read(candidate_path)
    same(candidate, tag=tag, version=VERSION, preview=True, formalRelease=False, game=f'.local/duke234/{tag}/game',
         source=f'docs/releases/BOSS-234-{tag}-source.json', inventory=f'docs/releases/BOSS-234-{tag}-files.json')
    game = ROOT / candidate['game']
    source = ROOT / candidate['source']
    inventory = ROOT / candidate['inventory']
    fp = candidate['fingerprint']
    same(candidate, sourceSHA256=digest(source), inventorySHA256=digest(inventory))
    same(fp, inventorySHA256=candidate['inventorySHA256'])
    meta = read(source)
    same(meta, version=VERSION, game=candidate['game'], preview=True, formalRelease=False, mutableDevelopment=False,
         build='ark-moba-duke234-211-preview', fileInventorySHA256=fp['inventorySHA256'],
         **{k: fp[k] for k in ('runtimeSHA256', 'coreSHA256', 'configSHA256', 'mapSHA256', 'solidsSHA256', 'capability')})
    inv = read(inventory)
    same(inv, version=VERSION, build=meta['build'], runtimeSHA256=fp['runtimeSHA256'])
    files = inv['files']
    require(OMIT < set(files), 'Expected desktop-only files missing')
    for key, name in [('runtime', 'assets/' + meta['runtime']), ('config', 'lan-config.json'),
                      ('core', 'lan-core.cjs'), ('manifest', 'assets-manifest.json')]:
        require(files[name]['sha256'] == fp[key + 'SHA256'], 'Wrong frozen ' + name)
    require(digest(HISTORY) == HISTORY_SHA, '2.0.9 preview receipt changed')
    previous = read(HISTORY)
    old = previous['android']
    same(old, applicationId=APP, versionCode=2000901, nativeVersion='2.0.9-preview')
    require(CODE > old['versionCode'], 'Preview version did not increase')
    prior_apk = next(x for x in previous['files'] if x['platform'] == 'android' and x['file'].endswith('.apk'))

    pack = ROOT / '.local/duke234-pack' / tag
    native = pack / 'native/android'
    out = pack / 'android-build'
    stage = out / 'verification'
    build = read(stage / 'build.json')
    apk = Path(build['apk']).resolve()
    require(apk.is_relative_to(out / 'outputs') and apk.name.endswith('-preview-signed.apk'), 'Unexpected APK path')
    require(Path(build['game']).resolve() == game and Path(build['sourceRoot']).resolve() == native,
            'Build should use the tag-specific game and wrapper')
    signed = dict(mode='preview-signed', preview=True, packageKind='preview', workflowGate='preview-not-release',
                  workflowFingerprint=None, testedSourceFingerprint=fp, upgradeOfFormal=False, applicationId=APP,
                  version=NATIVE, versionCode=CODE, actualAndroidDeviceTested=False, sha256=digest(apk))
    same(build, **signed, releaseApproval=False, bytes=apk.stat().st_size, buildToolsVersion='35.0.0',
         sourceSnapshotSHA256=digest(stage / 'source.json'), assetSnapshotSHA256=digest(stage / 'asset-snapshot.json'))
    integrity = read(stage / 'apk-integrity.json')
    same(integrity, **signed, passed=True, formalRelease=False, signatureVerified=True, signerSHA256=old['signerSHA256'],
         zipCRCVerified=True, alignmentVerified=True, nonDebuggable=True, sourceUnchanged=True, gameUnchanged=True,
         gameFiles=len(files) - len(OMIT), runtimeSHA256=fp['runtimeSHA256'])
    require(Path(integrity['apk']).resolve() == apk, 'Integrity receipt points at a different APK')
    for side in ('before', 'after'):
        gate = read(stage / f'preview-source-{side}.json')
        same(gate, passed=True, previewOnly=True, releaseApproval=False, files=len(files), testedSourceFingerprint=fp,
             **{k: candidate[k] for k in ('version', 'tag', 'preview', 'formalRelease', 'game', 'source', 'sourceSHA256',
                                          'inventory', 'inventorySHA256')})
    prep = read(native / 'preparation.json')
    same(prep, platform='android', preview=True, formalRelease=False, versionCode=CODE, versionName=NATIVE,
         source=candidate['source'], runtimeSHA256=fp['runtimeSHA256'])
    wrapper = read(stage / 'source.json')['files']
    require(wrapper.keys() == prep['files'].keys(), 'Android wrapper file list changed')
    for name, item in wrapper.items():
        path = native / name
        require(item['sha256'] == prep['files'][name]['sha256'] == digest(path)
                and item['bytes'] == path.stat().st_size, 'Android wrapper changed: ' + name)
    snapshot = read(stage / 'asset-snapshot.json')
    same(snapshot, runtime=meta['runtime'], assets=meta['assets'], excludedWindowsExecutables=[],
         sourceFiles={k: f['sha256'] for k, f in files.items()})
    require(Path(snapshot['game']).resolve() == game, 'Wrong game snapshot')
    for name, item in files.items():
        path = game / name
        require(item['bytes'] == path.stat().st_size and item['sha256'] == digest(path), 'Game changed: ' + name)
    signer = verify_identity(apk, sdk, java, old)
    payload = verify_payload(apk, game, files, snapshot, native)
    require(build['sha256'] == digest(apk), 'APK changed during verification')
    evidence = [stage / name for name in ('build.json', 'apk-integrity.json', 'preview-source-before.json',
                                          'preview-source-after.json', 'source.json', 'asset-snapshot.json')]
    evidence.extend([native / 'preparation.json', source, inventory, candidate_path, HISTORY, Path(__file__).resolve()])
    return dict(schema=1, task='BOSS-234-16', passed=True, platform='android', tag=tag, preview=True, formalRelease=False,
                releaseApproval=False, version=VERSION, nativeVersion=NATIVE, versionCode=CODE, applicationId=APP,
                artifact=dict(path=str(apk), bytes=build['bytes'], sha256=build['sha256']),
                testedSourceFingerprint=fp, runtimeSHA256=fp['runtimeSHA256'], sourceSHA256=candidate['sourceSHA256'],
                **payload, signerSHA256=signer, nativeFiles=len(wrapper),
                previousPreview=dict(receipt=HISTORY.relative_to(ROOT).as_posix(), receiptSHA256=HISTORY_SHA,
                                     sha256=prior_apk['sha256'], versionCode=old['versionCode'], sameSignature=True,
                                     sameApplicationId=True, binaryReverified=False),
                upgradeOfFormal=False, actualAndroidDeviceTested=False,
                verification=dict(signatureVerified=True, zipAligned=True, packagedAssetsVerified=True,
                                  apkCRCVerified=True, compressionVerified=True, nonDebuggable=True),
                evidence=[dict(path=f.relative_to(ROOT).as_posix(), sha256=digest(f)) for f in evidence])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('tag')
    parser.add_argument('--sdk', type=Path, default=Path.home() / 'dev/android-sdk')
    parser.add_argument('--java', type=Path, default=Path.home() / 'dev/jdk17/jdk-17.0.20+8/bin/java.exe')
    args = parser.parse_args()
    result = verify(args.tag, args.sdk, args.java)
    report = ROOT / 'reports/duke234' / args.tag / 'package/android-proof.json'
    report.parent.mkdir(parents=True, exist_ok=True)
    if report.exists():
        require(read(report) == result, 'Existing evidence differs, use a fresh build tag')
    else:
        with report.open('x', encoding='utf8', newline='\n') as stream:
            json.dump(result, stream, ensure_ascii=False, indent=2)
            stream.write('\n')
    print(json.dumps(dict(report=report.relative_to(ROOT).as_posix(), sha256=digest(report),
                          artifact=result['artifact']), ensure_ascii=False))
