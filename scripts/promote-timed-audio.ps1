param([Parameter(Mandatory=$true)][string]$WorkspaceRoot,
    [string]$StageName='timed-audio-build-20261022-v1',
    [string]$BackupName='pre-timed-audio-20261022-v1',
    [string]$Bundle='index--GQX-sfi.js')
$ErrorActionPreference = 'Stop'
if ($StageName -notmatch '^[a-zA-Z0-9_-]+$' -or $BackupName -notmatch '^[a-zA-Z0-9_-]+$' -or $Bundle -notmatch '^index-[a-zA-Z0-9_-]+\.js$') { throw 'Deployment names must be simple validated leaves' }
$deployRoot = (Resolve-Path -LiteralPath $WorkspaceRoot).Path
$deployMain = Join-Path $deployRoot 'migration-20261018-135349/projects/main'
$deployStage = Join-Path (Join-Path $deployMain 'outputs') $StageName
$deployDist = Join-Path $deployMain 'dist'
$deployBackup = Join-Path (Join-Path $deployRoot '.local-runtime/backups') $BackupName
$deployStatus = Get-Content -LiteralPath (Join-Path $deployRoot '.local-runtime/status.json') -Raw | ConvertFrom-Json
if ($deployStatus.running -ne $false -or $deployStatus.exitCode -ne 0) { throw 'Clean stop must be confirmed before promotion' }
if (Test-Path -LiteralPath $deployBackup) { throw 'Backup exists; refusing overwrite' }
if (!(Test-Path -LiteralPath (Join-Path (Join-Path $deployStage 'assets') $Bundle))) { throw 'Verified staged bundle missing' }
if (!(Get-Content -LiteralPath (Join-Path $deployStage 'index.html') -Raw).Contains($Bundle)) { throw 'Stage index does not reference expected bundle' }
New-Item -ItemType Directory -Path $deployBackup | Out-Null
New-Item -ItemType Directory -Path (Join-Path $deployBackup 'data') | Out-Null
$deployRecords = @()
foreach ($deployFile in (Get-ChildItem -LiteralPath (Join-Path $deployMain 'data') -File | Where-Object { $_.Extension -in '.json','.jsonl' })) {
    $deployTarget = Join-Path (Join-Path $deployBackup 'data') $deployFile.Name
    Copy-Item -LiteralPath $deployFile.FullName -Destination $deployTarget
    $deployHash = (Get-FileHash -LiteralPath $deployTarget -Algorithm SHA256).Hash
    if ($deployHash -ne (Get-FileHash -LiteralPath $deployFile.FullName -Algorithm SHA256).Hash) { throw 'Backup hash mismatch' }
    $deployRecords += [pscustomobject]@{name=$deployFile.Name;sha256=$deployHash;bytes=$deployFile.Length}
}
Copy-Item -LiteralPath $deployDist -Destination (Join-Path $deployBackup 'dist') -Recurse
[pscustomobject]@{schema='oi.deploy-backup.v1';files=$deployRecords;sqliteCopied=$false;sqliteOriginalPreserved=$true} |
    ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $deployBackup 'manifest.json') -Encoding utf8
foreach ($deployAsset in (Get-ChildItem -LiteralPath (Join-Path $deployStage 'assets') -File)) {
    $deployAssetTarget = Join-Path (Join-Path $deployDist 'assets') $deployAsset.Name
    if ((Test-Path -LiteralPath $deployAssetTarget) -and
        ((Get-FileHash -LiteralPath $deployAssetTarget -Algorithm SHA256).Hash -ne (Get-FileHash -LiteralPath $deployAsset.FullName -Algorithm SHA256).Hash)) {
        throw 'Existing hashed asset differs; refusing overwrite'
    }
    Copy-Item -LiteralPath $deployAsset.FullName -Destination $deployAssetTarget -Force
}
$deployIndex = Join-Path $deployDist '.timed-audio-index.html'
if (Test-Path -LiteralPath $deployIndex) { throw 'Unexpected staged index exists' }
Copy-Item -LiteralPath (Join-Path $deployStage 'index.html') -Destination $deployIndex
[IO.File]::Replace($deployIndex,(Join-Path $deployDist 'index.html'),(Join-Path $deployBackup 'index-before-promotion.html'))
[pscustomobject]@{backedUpFiles=$deployRecords.Count;backup=$deployBackup;promotedJs=$Bundle;oldAssetsPreserved=$true;sqliteAndDocumentAssetsLeftInPlace=$true} | ConvertTo-Json
