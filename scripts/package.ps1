$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$base = Split-Path $PSScriptRoot -Parent
Push-Location $base
try {
    & node scripts/check.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Catalog validation failed.' }
    & node scripts/build.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
    $testFiles = @(Get-ChildItem -LiteralPath tests -Filter '*.test.mjs' -File | ForEach-Object { $_.FullName })
    & node --test @testFiles
    if ($LASTEXITCODE -ne 0) { throw 'Core tests failed; package not created.' }
    $release = Join-Path $base 'release'
    $null = New-Item -ItemType Directory -Path $release -Force
    $stageRoot = Join-Path $release ('stage-' + [Guid]::NewGuid().ToString('N'))
    $stage = Join-Path $stageRoot 'bitburner-ja'
    $null = New-Item -ItemType Directory -Path $stage -Force
    $allowed = @('README.md','README_EN.md','CONTRIBUTING.md','CHANGELOG.md','LICENSE','THIRD_PARTY_NOTICES.md','Start.cmd','package.json','package-lock.json','.gitignore','.gitattributes','translations','runtime','patches','installer','scripts','tests','docs','licenses','.github')
    foreach ($name in $allowed) { Copy-Item -LiteralPath (Join-Path $base $name) -Destination $stage -Recurse }
    $null = New-Item -ItemType Directory -Path (Join-Path $stage 'dist')
    foreach ($file in @('bitburner-ja.runtime.js','profile.json','help-preview.html','maps-preview.html')) { Copy-Item -LiteralPath (Join-Path $base ('dist/' + $file)) -Destination (Join-Path $stage 'dist') }
    # Reproducible Node source is included, but no game copies, maps, logs, saves or dependency trees.
    $items = @(Get-ChildItem -LiteralPath $stage -Recurse -File -Force)
    $manifest = foreach ($item in ($items | Sort-Object FullName)) {
        $relative = $item.FullName.Substring($stage.Length + 1).Replace('\','/')
        if ($relative -match '(^|/)(upstream|test-output|node_modules|\.git)(/|$)' -or $relative -match '\.(exe|dll|asar|map|log|sav)$') { throw "Forbidden package file: $relative" }
        (Get-FileHash -LiteralPath $item.FullName -Algorithm SHA256).Hash.ToLowerInvariant() + '  ' + $relative
    }
    [IO.File]::WriteAllLines((Join-Path $stage 'MANIFEST.sha256'), [string[]]$manifest, (New-Object Text.UTF8Encoding($false)))
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $version = (Get-Content -LiteralPath (Join-Path $base 'package.json') -Raw | ConvertFrom-Json).version
    if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid package version.' }
    $zip = Join-Path $release ('bitburner-ja-' + $version + '-preview.zip')
    if (Test-Path -LiteralPath $zip) { throw "ZIP already exists; rename it before generating a new candidate: $zip" }
    [IO.Compression.ZipFile]::CreateFromDirectory($stageRoot, $zip, [IO.Compression.CompressionLevel]::Optimal, $false)
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
    [IO.File]::WriteAllText(($zip + '.sha256'), ($hash + '  ' + [IO.Path]::GetFileName($zip) + "`n"), (New-Object Text.UTF8Encoding($false)))
    Write-Output "Created $zip"
    Write-Output "SHA-256 $hash"
} finally { Pop-Location }
