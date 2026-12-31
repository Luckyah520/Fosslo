# Building Fosslo 0.70.1 on Windows

Version 0.70.1 uses app ID `local.orbit.gitbrowse`, version code 71, Android API 28 or newer, target API 35 and **ARM64** native libraries. Use a current Android System WebView.

1. Extract `Fosslo-0.70.1-source.zip` into a clean directory. Extract `Fosslo-0.70.1-arm64.zip` into the same directory so that `lib/arm64-v8a/*.so` sits alongside `assets/` and `res/`. Check both archive hashes against `SHA256SUMS` from the [same release](https://github.com/Luckyah520/Fosslo/releases/tag/v0.70.1). A Git checkout also needs these libraries.
2. Install PowerShell 7, JDK 17, Android SDK Platform 35 and Android SDK Build Tools 35.0.0. Set `JAVA_HOME` and `ANDROID_HOME` to their installation roots. From the directory that contains `build.ps1`, create the paths the script expects. The following junctions point at existing directories.

```powershell
New-Item -ItemType Directory -Path jdk,bt,sdk -Force | Out-Null
New-Item -ItemType Junction -Path jdk/jdk17 -Target $env:JAVA_HOME
New-Item -ItemType Junction -Path bt/android-15 -Target "$env:ANDROID_HOME/build-tools/35.0.0"
New-Item -ItemType Junction -Path sdk/android-35 -Target "$env:ANDROID_HOME/platforms/android-35"
```

3. Provide **your own** PKCS12 keystore as `local.p12` and its password as a single UTF-8 line in `pass.txt`. For a fresh development install, you can create a new keystore with the command below. Use the same password for the store and key. Keep both files private and out of version control. To update an existing installation, use its original signing key.

```powershell
& "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -storetype PKCS12 -keystore local.p12 -alias dev -keyalg RSA -keysize 3072 -validity 10000
```

4. Use Node.js 20 or newer. Install the build dependencies with `npm install --no-save --no-package-lock esbuild@0.25.12 acorn@8.15.0 playwright-core@1.66.1`. The compatibility build emits a separate ES2018 page for WebView below 86 or an unknown provider. Keep the original arm64 library archive from 0.70.1. The signed APK contains both versions of the web interface.

5. Run `pwsh -NoProfile -File ./build.ps1`. The script compiles Java, packages the assets and native libraries, signs the APK and runs signature verification. The result is `../outputs/search-compat/Fosslo-0.70.1.apk`. A self-signed development build cannot replace a build signed by another key.

## Regression checks

Use Node.js, Microsoft Edge and `playwright-core` for browser tests. The Python checks also need Python 3 and the JDK tools on PATH. From the source root, run these smoke tests. Browser tests use mock responses and do not establish real-device performance.

```powershell
node build-legacy.cjs
node checks82_names.cjs
node checks83_legacy.cjs
$env:PATH="$env:JAVA_HOME/bin;$env:PATH"
$env:PYTHONUTF8='1'
node checks42.cjs
node checks70_followup.cjs
node checks73_release.cjs
node checks74_back.cjs
node checks74_search.cjs
node checks75_theme.cjs
node checks76_likes.cjs
node checks77_taste.cjs
node checks78_ui_matrix.cjs
node checks79_rank.cjs
node checks80_topics.cjs
node checks85_reader.cjs
node checks86_search.cjs
node checks87_hidden_gems.cjs
node checks88_recovery.cjs
node checks89_translation_mode.cjs
node checks90_likes_entry.cjs
node checks91_accessibility.cjs
$env:FOSSLO_ASSETS='build-web/legacy'
node checks90_likes_entry.cjs
node checks91_accessibility.cjs
Remove-Item Env:FOSSLO_ASSETS
python auth-check40.py
python native-routes-check.py
```


## Native libraries

The [ARM64 archive](https://github.com/Luckyah520/Fosslo/releases/download/v0.70.1/Fosslo-0.70.1-arm64.zip) contains the 14 native files used by the APK. Verify the extracted libraries from the project root.

```powershell
Get-Content native.sha256 | ForEach-Object {
    $hash, $path = $_ -split '\s+', 2
    if ((Get-FileHash -Algorithm SHA256 -LiteralPath $path).Hash -ne $hash) {
        throw "Unexpected library hash for $path"
    }
}
```

The archive uses the Android ARM64 binaries of [llama.cpp b13640](https://github.com/ggml-org/llama.cpp/releases/tag/b13640). To assemble it yourself, copy the files listed in [native.sha256](native.sha256) from the upstream distribution and rename `llama-completion` to `libdigest.so`. Model weights and language packs are downloaded separately. See [third-party notices](THIRD_PARTY_NOTICES.md).
