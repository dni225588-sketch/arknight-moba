"""Verify the final signed APK against the frozen inventory and last delivered formal APK."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import zipfile

ROOT = Path(__file__).resolve().parents[1]
profile_path = subprocess.check_output(["node", str(ROOT / "tools/formal-release-profile.cjs")], encoding="utf8").strip()
PROFILE = json.loads(Path(profile_path).read_text(encoding="utf8"))
REPORTS = ROOT / PROFILE["reports"] / "android"
STAGE = ROOT / PROFILE["work"] / "dist"
APP = "cn.prts.arknightmoba"
SIGNED_BY = "23df8679b86458906de5dbe8548ac5f5273550a9ba2dfa456d38bf4033ed184c"
EXCLUDED = {"lan-core.cjs", "lan-config.json", "lan-server.cjs", "PRTS地图编辑器.html", "地图工作室说明.txt"}


def load(file):
    return json.loads(file.read_text(encoding="utf-8-sig"))


def sha(file):
    with file.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def run(*args):
    return subprocess.run([str(v) for v in args], capture_output=True, check=True).stdout.decode("utf8", errors="replace")


def ref(file):
    return {"path": file.relative_to(ROOT).as_posix(), "sha256": sha(file)}


def identity(file, aapt, java, signer):
    badge = run(aapt, "dump", "badging", file)
    m = re.search(r"package: name='([^']+)' versionCode='(\d+)' versionName='([^']+)'", badge)
    assert m and m[1] == APP
    assert "launchable-activity: name='cn.prts.arknightmoba.MainActivity'" in badge
    certs = re.findall(r"Signer #\d+ certificate SHA-256 digest: ([a-fA-F0-9]{64})", run(java, "-jar", signer, "verify", "--print-certs", file))
    assert [s.lower() for s in certs] == [SIGNED_BY]
    return int(m[2]), m[3]


def verify(build_dir):
    evidence = build_dir / "verification"
    build = load(evidence / "build.json")
    integrity = load(evidence / "apk-integrity.json")
    android_source = load(REPORTS / "native-source.json")
    state = load(ROOT / "docs/project-state.json")
    candidate = state["candidate"]
    source = ROOT / candidate["source"]
    inventory = ROOT / candidate["inventory"]
    meta = load(source)
    assert meta["version"] == PROFILE["version"] and meta["game"] == PROFILE["game"]
    assert sha(source) == candidate["sourceSHA256"] == android_source["sourceSHA256"]
    assert sha(inventory) == meta["fileInventorySHA256"] == candidate["inventorySHA256"]
    fp = candidate["fingerprint"]
    assert fp == integrity["fingerprint"] == build["workflowFingerprint"] == android_source["fingerprint"]
    assert integrity["sourceUnchanged"] and integrity["gameUnchanged"] and integrity["passed"]
    assert build["sourceSnapshotSHA256"] == android_source["sourceSnapshotSHA256"]
    assert build["packageKind"] == "release" and build["mode"] == "release" and not build["preview"]
    assert integrity["signatureVerified"] and integrity["alignmentVerified"] and integrity["nonDebuggable"]
    apk = Path(build["apk"])
    apk_sha = sha(apk)
    assert apk_sha == build["sha256"] == integrity["sha256"]
    sdk = Path.home() / "dev/android-sdk"
    tool = sdk / "build-tools/35.0.0"
    java = Path.home() / "dev/jdk17/jdk-17.0.20+8/bin/java.exe"
    previous = load(ROOT / PROFILE["previousOfficial"])["platforms"]["android"]
    prior = Path(previous["file"])
    assert sha(prior) == previous["sha256"]
    args = tool / "aapt2.exe", java, tool / "lib/apksigner.jar"
    assert identity(prior, *args) == (PROFILE["previousCode"], PROFILE["baseVersion"])
    assert identity(apk, *args) == (PROFILE["versionCode"], PROFILE["version"])
    assert integrity["previousVersionCode"] == PROFILE["previousCode"] and integrity["versionCode"] == PROFILE["versionCode"]
    files = load(inventory)["files"]
    with zipfile.ZipFile(apk) as z:
        names = z.namelist()
        assert len(names) == len(set(names)) and z.testzip() is None
        packaged = {n.removeprefix("assets/game/") for n in names if n.startswith("assets/game/") and not n.endswith("/")}
        assert packaged == set(files) - EXCLUDED
        for name in packaged:
            info = z.getinfo("assets/game/" + name)
            assert info.file_size == files[name]["bytes"], name
            with z.open(info) as stream:
                assert hashlib.file_digest(stream, "sha256").hexdigest() == files[name]["sha256"], name
        native_bridge = z.read("assets/shell/cloud-native199.js")
        family = meta["capability"].split("-v1-")[0]
        assert (family + "-v1-").encode() in native_bridge
        assert ("MOBILE TERMINAL · v"+PROFILE["version"]).encode() in z.read("assets/shell/index.html")
    STAGE.mkdir(parents=True, exist_ok=True)
    dest = STAGE / ("灰烬交汇_v"+PROFILE["version"]+"_安卓.apk")
    if not dest.exists():
        os.link(apk, dest)
    assert sha(dest) == apk_sha
    devices = run(sdk / "platform-tools/adb.exe", "devices", "-l").splitlines()[1:]
    proof = dict(integrity, version=meta["version"], source=source.relative_to(ROOT).as_posix(), sourceSHA256=sha(source),
        apk=str(dest), bytes=dest.stat().st_size, sha256=apk_sha, applicationId=APP, upgradeContinuityVerified=True,
        previousFormal={"version":PROFILE["baseVersion"],"versionCode":PROFILE["previousCode"],"sha256":previous["sha256"],"applicationId":APP},
        separatePreviewId="cn.prts.arknightmoba.hexpreview", exactGameFiles=len(packaged), excludedServerAndEditorRoots=sorted(EXCLUDED),
        actualAndroidDeviceTested=False, adbReportedEndpoints=len([line for line in devices if line.strip()]),
        nativeBridgeFamily=family, evidence=[ref(evidence / "build.json"),ref(evidence / "apk-integrity.json"),ref(REPORTS / "native-source.json")])
    (REPORTS / "apk-integrity.json").write_text(json.dumps(proof, ensure_ascii=False, indent=2) + "\n", encoding="utf8")
    print(json.dumps({"apk":str(dest),"bytes":dest.stat().st_size,"sha256":apk_sha,"exactGameFiles":len(packaged)},ensure_ascii=False))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--build-dir", type=Path, required=True)
    verify(parser.parse_args().build_dir.resolve())
