# Android client source

Current package: **2.0.3**, `versionCode=2000300`, package ID `cn.prts.arknightmoba`. The previously delivered 2.0.2 package has versionCode2000200; keep the same release signing certificate for an in-place upgrade. Existing `199` class/bridge names are protocol identifiers and remain stable.

Place this directory at `native/android/` below the repository root, alongside the existing `native/release197/` history. The root retains its existing `game/` and `tools/` directories. This is the existing Android Java/WebView client with its native HTTPS app-assets loader, restricted cloud API bridge, offline mode, LAN entry, replay handling and audio lifecycle. It uses Android SDK command-line tools; it does not require Gradle or Android Studio.

The main shell reads the game's existing `ark-ui-theme23` preference on the same app-assets origin. It preserves the three game themes and their legacy fallback without introducing a separate theme selector or preference key.

## Cloud capability compatibility

The restricted bridge allows `GET /api/capabilities` for the game's read-only compatibility handshake. JSON POSTs and intercepted GETs preserve the fixed `X-Ark-Client-Capabilities` header; its nonempty value must match `talulah202-v1-[a-f0-9]{16}-[a-f0-9]{16}` exactly. The private POST channel accepts only the serialized authorization and capability header fields. Arbitrary headers and upstream URLs are not exposed.

Player `/api/events` and spectator `/api/spectator-stream` queries accept exactly one valid `token` and an optional single `cap202` with the same capability format, in either order. Duplicate or unknown parameters, malformed values and conflicting header/query capabilities are rejected. Legacy requests without a capability remain supported by the bridge; the server decides whether that client version is compatible. Fixed upstream, trusted document checks, token validation, redirect refusal and the 8192-byte request-body limit remain in force.

## Local tests without Android SDK or signing keys

Install Node.js 22+ and JDK 17; add `node`, `java` and `javac` to `PATH`, or set `JAVA_HOME`.

```sh
node native/android/generate-audio197.cjs --verify
node native/android/test.cjs
node native/android/source-info.cjs
```

The runner checks the auditable audio JS against its generated Java string, runs 60 Java proxy tests against a loopback HTTP/SSE fixture, and runs 15 JavaScript bridge tests. It writes only to a fresh `dist/android-tests/` directory. For a repeated run choose another `--output-root`, for example `node native/android/test.cjs --output-root dist/android-tests-next`.

The Java tests cover the fixed upstream policy, player/spectator token formats, path/method denial, real JSON POSTs, UTF-8 body limits, redirect refusal, streaming SSE, connection release, cancellation and response limits. The JS tests cover early calls waiting for the private port, origin checks, abort cleanup, request IDs, stale replies and page exit. These are not Android device tests.

Capability tests also pass the actual JS-serialized POST and both stream URLs into the Java proxy and verify their headers, UTF-8 body and query at a real loopback HTTP/SSE server. They cover handshake GET-only policy, malformed capability values, duplicate parameters and header/query conflicts. This JVM/JS fixture does not exercise Android WebView MessagePort or device interception.

`AudioLifecycle197.java` is a small generated source file, retained for direct Java compilation. After editing `app/src/main/assets/shell/audio-lifecycle197.js`, run `node native/android/generate-audio197.cjs` and review both changes. Normal builds run its `--verify` check.

## Build an unsigned APK

The proven ZIP assembly requires **Windows PowerShell 5.1** and the `build.ps1` UTF-8 BOM. Node, Python 3.9+, JDK 17 and Android SDK platform/build-tools 35 must be installed independently. Set `JAVA_HOME` and `ANDROID_SDK_ROOT` (or `ANDROID_HOME`). No SDK, JDK or signing files belong in Git.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native/android/build.ps1 -Unsigned
```

Unsigned is also the default when neither signing switch is supplied. These are explicitly **preview** artifacts: filenames end in `-preview-unsigned.apk`, with `preview=true` and `packageKind=preview` in the receipt. The existing `mode=unsigned` verifier field remains compatible. It compiles Java/API 35, generates DEX/resources, normalizes ZIP paths, aligns the APK, checks exact game/source hashes and runs package verification. A preview receipt cannot authorize delivery; an unsigned APK cannot be installed until signed.

The tools locate the repository by walking upward to `package.json` plus `game/`. Defaults are `GameDir=<repo>/game` and `OutputRoot=<repo>/dist/android` (equivalently `../../game` and `../../dist/android` from `native/android/`). Pass `-GameDir`, `-OutputRoot`, `-SdkRoot`, `-JavaHome`, `-BuildToolsVersion`, `-ApiLevel`, `-NodePath` or `-PythonPath` when needed. The output must be a new directory outside the Android and game source trees. Existing builds are never deleted or overwritten. Use a new output path for each build.

`prepare-assets.cjs` requires all eight canonical game root files and validates every manifested resource's safe filename, extension, byte length and content address where supplied. It packages game assets once into the output stage, excludes Windows executables, and uses the existing offline editor-map stub. It never copies generated game resources into `native/android/app/src/main/assets/` or modifies the game source.

## Explicit release signing

`-Release` first runs `tools/workflow.cjs gate --phase=package --platform=android`. Missing candidate acceptance or authorization stops the build before staging, compilation or signing. Local signing credentials do not substitute for this workflow gate. Published historical receipts cannot approve a new release.

Before output is created, the formal gate's version must match this versioned manifest, versionCode, app/proxy/shell labels and the selected game's runtime. Update native version declarations together when advancing the candidate; approval of a newer candidate cannot produce an APK carrying the old release identity. The source is checked again before the build proof is finalized.

The historical `tools/build-android-release201.ps1`, `202.ps1` and `203.ps1` wrappers are retained as history but now stop immediately. They no longer read signing configuration, build or automatically copy an APK to the desktop. Use the separate current steps below; do not remove the retired-entry guard to revive automatic delivery.

Keep the existing production keystore outside the repository. Supply its path and alias explicitly. Put passwords in environment variables through your local secret manager or secure terminal setup; do not put passwords in arguments, source files, documentation, CI logs or a committed `signing.json`.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native/android/build.ps1 -Release `
  -OutputRoot dist/android-release `
  -KeystorePath 'X:\private-signing\release.jks' -KeyAlias 'your-existing-alias' `
  -StorePassEnv ARK_ANDROID_KEYSTORE_PASSWORD -KeyPassEnv ARK_ANDROID_KEY_PASSWORD
```

If the key-password variable is unset, the tool uses the keystore-password variable. Password values are passed to `apksigner` through its `env:` interface, never interpolated into command arguments or reports. The keystore is read in place, never copied to the build or APK. `-Unsigned` and `-Release` cannot be combined.

Use `-ExpectedSignerSHA256` with the public certificate digest to check release identity. To additionally check upgrade continuity against an existing signed APK:

```sh
python native/android/verify-apk.py --output-root dist/android-release --sdk <sdk-directory> --previous-apk <previous-signed-apk>
```

The formal `build.json` records the complete eight-field `workflowFingerprint` returned by package approval. The APK verifier compares the actual source snapshot's runtime, core, configuration and manifest hashes to it; configuration identity also binds the approved map and collision data. `apk-integrity.json` retains that full `fingerprint`, alongside package and signature results. An unsigned preview cannot claim this release fingerprint.

After the package and upgrade verification pass, record the artifact path, size, SHA-256 and proof hash under `candidate.artifacts` in [project-state.json](../../docs/project-state.json), following the receipt requirements in [workflow.md](../../docs/workflow.md). The proof must bind the current version and full source fingerprint and include the verified signer plus upgrade continuity. Then run the independent delivery check:

```sh
node tools/workflow.cjs gate --phase=deliver --platform=android
```

Only the current delivery entry may copy the verified artifact after that check. Building/signing is package approval; it does not authorize delivery. Keep package output in a fresh staging directory until delivery is approved.

Historical `deliver-release20x` and `prepare-cloud20x` scripts are pinned to their own version and source runtime. They cannot publish a later approved candidate. Historical one-shot promotion and record-rewriting entries are retired; read-only source verifiers and isolated preview composition libraries remain available.

The verifier accepts `--java` or `JAVA_HOME`. A previous APK and private release key are not needed for unsigned CI. Update the manifest's `versionCode` before publishing an upgrade to an already shipped version; this source alone does not publish releases.

## Git and validation boundaries

Commit `app/src/main/` source/resources/shell, the two tests and the small build/check scripts in this directory. Keep `dist/`, build/cache/output/report directories, duplicated game assets, class/DEX/JAR/APK files, keystores, passwords and local signing configuration out of Git. The provided ignore and attribute files retain reviewed source bytes and the PowerShell BOM.

Existing repository CI can run `node native/android/test.cjs` after setting up Node and Java. Add an unsigned Windows SDK build as a separate job if desired; no release secrets are needed for pull requests. The repository's portable-source bundler must explicitly include the safe Android source directory if its `dist/` source package should also contain Android build support.

The unit tests do not prove real Android WebView MessagePort origin/timing behavior, native EventSource interoperability, visuals or frame rate. Package verification checks CRC, alignment, non-debuggable manifest, included code/resources and an explicit release signature when requested. Physical device startup, cloud join/leave/reconnect, background/foreground, offline play and memory/performance remain device acceptance checks. No physical-device pass is claimed here.
