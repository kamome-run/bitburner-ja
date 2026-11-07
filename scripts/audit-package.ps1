param([string]$ZipPath)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$base = Split-Path $PSScriptRoot -Parent
if (-not $ZipPath) {
    $version = (Get-Content -LiteralPath (Join-Path $base 'package.json') -Raw | ConvertFrom-Json).version
    $ZipPath = Join-Path $base ('release/bitburner-ja-' + $version + '-preview.zip')
}
$zipFull = [IO.Path]::GetFullPath($ZipPath)
$expected = ((Get-Content -LiteralPath ($zipFull + '.sha256') -Raw) -split '\s+')[0]
if ((Get-FileHash -LiteralPath $zipFull -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'ZIP hash mismatch.' }
Add-Type -AssemblyName System.IO.Compression.FileSystem
$dest = Join-Path $base ('test-output/unpacked-' + [Guid]::NewGuid().ToString('N'))
$null = New-Item -ItemType Directory -Path $dest -Force
$archive = [IO.Compression.ZipFile]::OpenRead($zipFull)
try {
    foreach ($entry in $archive.Entries) {
        $full = [IO.Path]::GetFullPath((Join-Path $dest $entry.FullName))
        if (-not $full.StartsWith($dest + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'ZIP traversal.' }
        if ($entry.FullName -match '(^|/)(upstream|test-output|node_modules|\.git)(/|$)|\.(exe|dll|asar|map|log|sav)$') { throw 'Forbidden ZIP member.' }
    }
} finally { $archive.Dispose() }
[IO.Compression.ZipFile]::ExtractToDirectory($zipFull, $dest)
$root = Join-Path $dest 'bitburner-ja'
$lines = @(Get-Content -LiteralPath (Join-Path $root 'MANIFEST.sha256') -Encoding UTF8)
foreach ($line in $lines) {
    if ($line -notmatch '^([0-9a-f]{64})  (.+)$') { throw 'Invalid manifest.' }
    $hash = $Matches[1]; $relative = $Matches[2]
    $full = [IO.Path]::GetFullPath((Join-Path $root $relative))
    if (-not $full.StartsWith($root + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Manifest traversal.' }
    if ((Get-FileHash -LiteralPath $full -Algorithm SHA256).Hash.ToLowerInvariant() -ne $hash) { throw "Member hash mismatch: $relative" }
    $content = [IO.File]::ReadAllText($full)
    if ($env:USERPROFILE -and $content.Contains($env:USERPROFILE)) { throw "User profile path leaked: $relative" }
}
if (@(Get-ChildItem -LiteralPath $root -Recurse -File -Force).Count -ne $lines.Count + 1) { throw 'Unlisted ZIP member.' }
Write-Output "PASS: ZIP and $($lines.Count) member hashes, allowlist and user-profile-path scan."
Write-Output "Unpacked for review: $root"
