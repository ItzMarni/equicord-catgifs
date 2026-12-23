$ErrorActionPreference = "Stop"

$ClientDir = if ($env:CLIENT_DIR) { $env:CLIENT_DIR } else { Join-Path $PSScriptRoot "..\Equicord" }
if (-not (Test-Path (Join-Path $ClientDir "src"))) {
    throw "No Equicord or Vencord checkout at $ClientDir. Set CLIENT_DIR to its path."
}

$PluginDir = Join-Path $ClientDir "src\userplugins\catgifs"
if (Test-Path $PluginDir) { Remove-Item -Recurse -Force $PluginDir }
New-Item -ItemType Directory -Force $PluginDir | Out-Null
Copy-Item (Join-Path $PSScriptRoot "src\*") $PluginDir

Set-Location $ClientDir
corepack pnpm --config.verify-deps-before-run=false build
exit $LASTEXITCODE
