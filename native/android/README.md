# Android client source

Place this directory at `native/android/` below the repository root, alongside the existing `native/release197/` history. The root retains its existing `game/` and `tools/` directories. This is the existing Android Java/WebView client with its native HTTPS app-assets loader, restricted cloud API bridge, offline mode, LAN entry, replay handling and audio lifecycle. It uses Android SDK command-line tools; it does not require Gradle or Android Studio.

The main shell reads the game's existing `ark-ui-theme23` preference on the same app-assets origin. It preserves the three game themes and their legacy fallback without introducing a separate theme selector or preference key.

## Local tests without Android SDK or signing keys

Install Node.js 22+ and JDK 17; add `node`, `java` and `javac` to `PATH`, or set `JAVA_HOME`.

```sh
node native/android/generate-audio197.cjs --verify
node native/android/test.cjs
node native/android/source-info.cjs
```

The runner checks the auditable audio JS against its generated Java string, runs 37 Java proxy tests against a loopback HTTP/SSE fixture, and runs 11 JavaScript bridge tests. It writes only to a fresh `dist/android-tests/` directory. For a repeated run choose another `--output-root`, for example `node native/android/test.cjs --output-root dist/android-tests-next`.

The Java tests cover the fixed upstream policy, player/spectator token formats, path/method denial, real JSON POSTs, UTF-8 body limits, redirect refusal, streaming SSE, connection release, cancellation and response limits. The JS tests cover early calls waiting for the private port, origin checks, abort cleanup, request IDs, stale replies and page exit. These are not Android device tests.

`AudioLifecycle197.java` is a small generated source file, retained for direct Java compilation. After editing `app/src/main/assets/shell/audio-lifecycle197.js`, run `node native/android/generate-audio197.cjs` and review both changes. Normal builds run its `--verify` check.

## Build an unsigned APK

The proven ZIP assembly requires **Windows PowerShell 5.1** and the `build.ps1` UTF-8 BOM. Node, Python 3.9+, JDK 17 and Android SDK platform/build-tools 35 must be installed independently. Set `JAVA_HOME` and `ANDROID_SDK_ROOT` (or `ANDROID_HOME`). No SDK, JDK or signing files belong in Git.

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File native/android/build.ps1 -Unsigned
```

Unsigned is also the default when neither signing switch is supplied. It compiles Java/API 35, generates DEX/resources, normalizes ZIP paths, aligns the APK, checks exact game/source hashes and runs package verification. An unsigned APK is a build artifact and cannot be installed until signed.

The tools locate the repository by walking upward to `package.json` plus `game/`. Defaults are `GameDir=<repo>/game` and `OutputRoot=<repo>/dist/android` (equivalently `../../game` and `../../dist/android` from `native/android/`). Pass `-GameDir`, `-OutputRoot`, `-SdkRoot`, `-JavaHome`, `-BuildToolsVersion`, `-ApiLevel`, `-NodePath` or `-PythonPath` when needed. The output must be a new directory outside the Android and game source trees. Existing builds are never deleted or overwritten. Use a new output path for each build.

`prepare-assets.cjs` requires all eight canonical game root files and validates every manifested resource's safe filename, extension, byte length and content address where supplied. It packages game assets once into the output stage, excludes Windows executables, and uses the existing offline editor-map stub. It never copies generated game resources into `native/android/app/src/main/assets/` or modifies the game source.

## Explicit release signing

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

The verifier accepts `--java` or `JAVA_HOME`. A previous APK and private release key are not needed for unsigned CI. Update the manifest's `versionCode` before publishing an upgrade to an already shipped version; this source alone does not publish releases.

## Git and validation boundaries

Commit `app/src/main/` source/resources/shell, the two tests and the small build/check scripts in this directory. Keep `dist/`, build/cache/output/report directories, duplicated game assets, class/DEX/JAR/APK files, keystores, passwords and local signing configuration out of Git. The provided ignore and attribute files retain reviewed source bytes and the PowerShell BOM.

Existing repository CI can run `node native/android/test.cjs` after setting up Node and Java. Add an unsigned Windows SDK build as a separate job if desired; no release secrets are needed for pull requests. The repository's portable-source bundler must explicitly include the safe Android source directory if its `dist/` source package should also contain Android build support.

The unit tests do not prove real Android WebView MessagePort origin/timing behavior, native EventSource interoperability, visuals or frame rate. Package verification checks CRC, alignment, non-debuggable manifest, included code/resources and an explicit release signature when requested. Physical device startup, cloud join/leave/reconnect, background/foreground, offline play and memory/performance remain device acceptance checks. No physical-device pass is claimed here.
