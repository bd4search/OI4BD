param([Parameter(Mandatory=$true)][string]$WorkspaceRoot)
$ErrorActionPreference = 'Stop'
$fetchRoot = (Resolve-Path -LiteralPath $WorkspaceRoot).Path
$fetchMain = Join-Path $fetchRoot 'migration-20261018-135349/projects/main'
$fetchStage = Join-Path $fetchMain 'outputs/audio-fetch-binding-build-20261021-v1'
$fetchDist = Join-Path $fetchMain 'dist'
$fetchBackup = Join-Path $fetchRoot '.local-runtime/backups/pre-audio-fetch-binding-20261021-v1'
$fetchBefore = Get-Content -LiteralPath (Join-Path $fetchRoot '.local-runtime/status.json') -Raw | ConvertFrom-Json
if ($fetchBefore.running -ne $true) { throw 'Expected existing live server; no server start/stop performed' }
if (Test-Path -LiteralPath $fetchBackup) { throw 'Backup exists; refusing overwrite' }
if (!(Test-Path -LiteralPath (Join-Path $fetchStage 'assets/index-DtGzxIFL.js'))) { throw 'Verified bundle missing' }
$fetchIndexStage = Join-Path $fetchDist '.fetch-binding-index.html'
if (Test-Path -LiteralPath $fetchIndexStage) { throw 'Unexpected staged index exists' }
New-Item -ItemType Directory -Path $fetchBackup | Out-Null
foreach ($fetchAsset in (Get-ChildItem -LiteralPath (Join-Path $fetchStage 'assets') -File)) {
    Copy-Item -LiteralPath $fetchAsset.FullName -Destination (Join-Path (Join-Path $fetchDist 'assets') $fetchAsset.Name) -Force
}
Copy-Item -LiteralPath (Join-Path $fetchStage 'index.html') -Destination $fetchIndexStage
[IO.File]::Replace($fetchIndexStage,(Join-Path $fetchDist 'index.html'),(Join-Path $fetchBackup 'index-before-promotion.html'))
$fetchAfter = Get-Content -LiteralPath (Join-Path $fetchRoot '.local-runtime/status.json') -Raw | ConvertFrom-Json
if ($fetchAfter.runId -ne $fetchBefore.runId -or $fetchAfter.serverPid -ne $fetchBefore.serverPid) { throw 'Server changed unexpectedly; inspect before proceeding' }
# Generated deployment receipt; no account state, credential or waveform is read.
$fetchReceipt = [pscustomobject]@{schema='oi.frontend-promotion.v1';js='index-DtGzxIFL.js';serverRunId=$fetchAfter.runId;serverPid=$fetchAfter.serverPid;serverRestarted=$false;oldAssetsPreserved=$true;productionDataDirectoryTouched=$false}
$fetchReceipt | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $fetchBackup 'receipt.json') -Encoding utf8
$fetchReceipt | ConvertTo-Json
