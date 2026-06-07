$ErrorActionPreference = "Stop"

$root = Resolve-Path -LiteralPath (Join-Path $PSScriptRoot "..")
$source = Resolve-Path -LiteralPath (Join-Path $root "dist\win-unpacked")
$sourceAsar = Join-Path $source "resources\app.asar"
$dest = Join-Path $env:LOCALAPPDATA "Programs\Cue"
$destExe = Join-Path $dest "Cue.exe"
$destAsar = Join-Path $dest "resources\app.asar"
$asar = Join-Path $root "node_modules\.bin\asar.cmd"

if (-not (Test-Path -LiteralPath $sourceAsar)) { throw "Missing packaged app.asar. Run npm run dist:win:fast first." }
if (-not (Test-Path -LiteralPath $destExe)) { throw "Installed Cue.exe not found at $destExe" }
if (-not (Test-Path -LiteralPath $asar)) { throw "asar CLI not found at $asar. Run npm install first." }

$builtMain = Join-Path $root "out\main\index.js"
if ((Test-Path -LiteralPath $builtMain) -and ((Get-Item -LiteralPath $sourceAsar).LastWriteTime -lt (Get-Item -LiteralPath $builtMain).LastWriteTime)) {
  throw "Packaged app.asar is older than the latest build. Run npm run dist:win:fast before deploy."
}

function Test-CueAsar($path) {
  $item = Get-Item -LiteralPath $path
  if ($item.Length -lt 1000000) { throw "Refusing malformed app.asar ($($item.Length) bytes): $path" }

  $list = & $asar list $path
  foreach ($required in @("\package.json", "\out\main\index.js", "\out\preload\index.js", "\out\renderer\index.html")) {
    if ($list -notcontains $required) { throw "app.asar is missing $required`: $path" }
  }
}

Test-CueAsar $sourceAsar

Get-Process Cue -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -eq $destExe } |
  Stop-Process -Force

Start-Sleep -Seconds 1
Copy-Item -Path (Join-Path $source "*") -Destination $dest -Recurse -Force
Test-CueAsar $destAsar

Start-Process -FilePath $destExe -WindowStyle Hidden
Start-Sleep -Seconds 2

Get-Process Cue -ErrorAction SilentlyContinue |
  Where-Object { $_.Path -eq $destExe } |
  Select-Object ProcessName, Id, StartTime, Path
