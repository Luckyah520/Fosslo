param([string]$ToolRoot='.',[string]$SigningRoot='.')
$ErrorActionPreference='Stop'
$env:PATH=(Get-ChildItem -LiteralPath "$ToolRoot/jdk" -Directory | Select-Object -First 1).FullName+"\bin;"+$env:PATH
New-Item -ItemType Directory -Force classes,../outputs/search-compat | Out-Null
$bt="$ToolRoot/bt/android-15"
$jar="$ToolRoot/sdk/android-35/android.jar"
function CheckBuild { if($LASTEXITCODE){throw "failed $LASTEXITCODE"} }
node build-legacy.cjs
CheckBuild
javac -encoding UTF-8 --release 8 -cp $jar -d classes Main.java
CheckBuild
$files=(Get-ChildItem classes -Filter *.class -Recurse).FullName
java -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --min-api 28 --lib $jar $files
CheckBuild
& "$bt/aapt.exe" package -f -M AndroidManifest.xml -I $jar -S res -A assets -A build-web -F base.apk
CheckBuild
& "$bt/aapt.exe" add base.apk classes.dex @((Get-ChildItem lib/arm64-v8a/*.so | ForEach-Object {"lib/arm64-v8a/"+$_.Name}))
CheckBuild
& "$bt/zipalign.exe" -f 4 base.apk aligned.apk
CheckBuild
# Never generate a replacement key automatically. A new key would prevent updates
# over existing Fosslo installations signed with the original certificate.
$key=Join-Path $SigningRoot 'local.p12'
$secret=Join-Path $SigningRoot 'pass.txt'
if(!(Test-Path -LiteralPath $key) -or !(Test-Path -LiteralPath $secret)){
 throw "Missing signing material. Put the original local.p12 and pass.txt in the signing directory. Do not generate a new key."
}
$out='../outputs/search-compat/Fosslo-0.70.1.apk'
java -jar "$bt/lib/apksigner.jar" sign --ks $key --ks-pass "file:$secret" --v4-signing-enabled false --out $out aligned.apk
CheckBuild
java -jar "$bt/lib/apksigner.jar" verify --verbose $out
CheckBuild
