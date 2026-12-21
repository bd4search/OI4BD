param([Parameter(Mandatory=$true)][string]$WorkspaceRoot)
$ErrorActionPreference = 'Stop'
$deployRoot = (Resolve-Path -LiteralPath $WorkspaceRoot).Path
$deployMain = Join-Path $deployRoot 'migration-20261018-135349/projects/main'
$deployStage = Join-Path $deployMain 'outputs/nerve-loop-build-20261021-v1'
$deployDist = Join-Path $deployMain 'dist'
$deployBackup = Join-Path $deployRoot '.local-runtime/backups/pre-nerve-loop-20261021-v1'
$deployStatus = Get-Content -LiteralPath (Join-Path $deployRoot '.local-runtime/status.json') -Raw | ConvertFrom-Json
if ($deployStatus.running -ne $false -or $deployStatus.exitCode -ne 0) { throw 'Clean stop must be confirmed before promotion' }
if (Test-Path -LiteralPath $deployBackup) { throw 'Backup folder already exists; refusing overwrite' }
if (!(Test-Path -LiteralPath (Join-Path $deployStage 'assets/index-qHvc0sDE.js'))) { throw 'Verified staged bundle missing' }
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
# Generated operational manifest; never contains account contents or credentials.
[pscustomobject]@{schema='oi.deploy-backup.v1';files=$deployRecords;sqliteCopied=$false;sqliteOriginalPreserved=$true} |
    ConvertTo-Json -Depth 5 | Set-Content -LiteralPath (Join-Path $deployBackup 'manifest.json') -Encoding utf8
foreach ($deployAsset in (Get-ChildItem -LiteralPath (Join-Path $deployStage 'assets') -File)) {
    Copy-Item -LiteralPath $deployAsset.FullName -Destination (Join-Path (Join-Path $deployDist 'assets') $deployAsset.Name) -Force
}
$deployIndex = Join-Path $deployDist '.nerve-loop-index.html'
if (Test-Path -LiteralPath $deployIndex) { throw 'Unexpected staged index exists' }
Copy-Item -LiteralPath (Join-Path $deployStage 'index.html') -Destination $deployIndex
[IO.File]::Replace($deployIndex,(Join-Path $deployDist 'index.html'),(Join-Path $deployBackup 'index-before-promotion.html'))
[pscustomobject]@{backedUpFiles=$deployRecords.Count;backup=$deployBackup;promotedJs='index-qHvc0sDE.js';oldAssetsPreserved=$true;sqliteAndDocumentAssetsLeftInPlace=$true} | ConvertTo-Json
