# Script to package LootOps for server deployment
$ErrorActionPreference = "Stop"

$workspaceRoot = $PSScriptRoot | Split-Path -Parent
$stagingDir = Join-Path $workspaceRoot "deploy-staging"
$zipOutput = Join-Path $workspaceRoot "lootops-deploy.zip"

Write-Host ">>> Ensuring fresh production build..."
npm run build

Write-Host ">>> Cleaning previous staging and zip..."
if (Test-Path $stagingDir) { Remove-Item -Path $stagingDir -Recurse -Force }
if (Test-Path $zipOutput) { Remove-Item -Path $zipOutput -Force }

New-Item -ItemType Directory -Path $stagingDir | Out-Null

Write-Host ">>> Copying files into staging..."
$itemsToCopy = @(
    "src",
    "public",
    "data",
    "server.js",
    "server.cjs",
    "package.json",
    "package-lock.json",
    "next.config.ts",
    "tsconfig.json",
    ".env.local",
    ".env.example",
    "DEPLOY.md",
    "README.md"
)

foreach ($item in $itemsToCopy) {
    $srcPath = Join-Path $workspaceRoot $item
    if (Test-Path $srcPath) {
        if ($item -eq "data") {
            $dataStaging = New-Item -ItemType Directory -Path (Join-Path $stagingDir "data")
            Get-ChildItem -LiteralPath $srcPath | Where-Object {
                $_.Name -ne "discord_backup.key" -and $_.Name -ne "discord_deliveries" -and $_.Name -notlike "discord_subscriptions.json*"
            } | ForEach-Object {
                Copy-Item -LiteralPath $_.FullName -Destination $dataStaging.FullName -Recurse -Force
            }
        } else {
            Copy-Item -Path $srcPath -Destination $stagingDir -Recurse -Force
        }
        Write-Host "  + Copied $item"
    }
}

Write-Host ">>> Copying production .next build (excluding cache and dev)..."
$nextStaging = Join-Path $stagingDir ".next"
New-Item -ItemType Directory -Path $nextStaging | Out-Null

$nextItems = @("build", "server", "static", "types")
foreach ($nItem in $nextItems) {
    $nPath = Join-Path $workspaceRoot ".next\$nItem"
    if (Test-Path $nPath) {
        Copy-Item -Path $nPath -Destination $nextStaging -Recurse -Force
        Write-Host "  + Copied .next\$nItem"
    }
}

# Copy top-level files in .next (like BUILD_ID, package.json, etc.)
Get-ChildItem -Path (Join-Path $workspaceRoot ".next") -File | ForEach-Object {
    Copy-Item -Path $_.FullName -Destination $nextStaging -Force
    Write-Host "  + Copied .next\$($_.Name)"
}

Write-Host ">>> Compressing staging directory into $zipOutput..."
Compress-Archive -Path "$stagingDir\*" -DestinationPath $zipOutput -CompressionLevel Optimal

Write-Host ">>> Cleaning up staging directory..."
Remove-Item -Path $stagingDir -Recurse -Force

$zipItem = Get-Item $zipOutput
$zipSizeMb = [math]::Round($zipItem.Length / 1MB, 2)
Write-Host ">>> SUCCESS! Deployment zip created: $zipOutput ($zipSizeMb MB)"
