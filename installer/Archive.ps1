# Loaded inside PatchCore. Only the pinned 3.0.2 archive uses this layout.
function Get-ArchiveEntry([byte[]]$Data, [long]$Offset) {
    if ($Data.Length -gt 4194304) { throw 'Single ASAR block limit exceeded.' }
    $hash = Get-BytesSha $Data
    return '{"size":' + $Data.Length + ',"offset":"' + $Offset + '","integrity":{"algorithm":"SHA256","hash":"' + $hash + '","blockSize":4194304,"blocks":["' + $hash + '"]}}'
}

function Write-TranslatedArchive($Source, $Temp, [byte[]]$Payload) {
    $inputFile = [IO.File]::OpenRead($Source)
    try {
        $reader = [IO.BinaryReader]::new($inputFile)
        $inputFile.Position = 4
        $base = 8 + $reader.ReadInt32()
        $inputFile.Position = 12
        $header = $script:Utf8.GetString($reader.ReadBytes($reader.ReadInt32()))
        $size = $inputFile.Length - $base
        # Keep all packed offsets, node modules and unpacked entries intact.
        # Append a new index and runtime, redirect the index entry in the header.
        $inputFile.Position = $base + 139202688
        $html = $script:Utf8.GetString($reader.ReadBytes(1112))
        $main = '<script defer src=dist/main.bundle.js></script>'
        if (!$html.Contains($main)) { throw 'Unexpected main script.' }
        $index = $script:Utf8.GetBytes($html.Replace($main, '<script defer src="dist/bitburner-ja.runtime.js"></script>' + $main))
        $entry = [regex]::Match($header, '"index\.html":\{"size":1112,"offset":"139202688","integrity":\{[^{}]+\}\}')
        if (!$entry.Success) { throw 'Unexpected index entry.' }
        $header = $header.Replace($entry.Value, '"index.html":' + (Get-ArchiveEntry $index $size))
        $dist = '"dist":{"files":{"301.bundle.js":'
        if (!$header.Contains($dist)) { throw 'Unexpected dist directory.' }
        $header = $header.Replace($dist, '"dist":{"files":{"bitburner-ja.runtime.js":' + (Get-ArchiveEntry $Payload ($size + $index.Length)) + ',"301.bundle.js":')
        $json = $script:Utf8.GetBytes($header)
        $pad = (4 - ($json.Length % 4)) % 4
        $outputFile = [IO.File]::Open($Temp, 'CreateNew', 'Write', 'None')
        try {
            $writer = [IO.BinaryWriter]::new($outputFile)
            foreach ($n in @(4, (8 + $json.Length + $pad), (4 + $json.Length + $pad), $json.Length)) { $writer.Write([int]$n) }
            $writer.Write($json)
            $writer.Write([byte[]]::new($pad))
            $inputFile.Position = $base
            $inputFile.CopyTo($outputFile)
            $writer.Write($index)
            $writer.Write($Payload)
            $outputFile.Flush($true)
        } finally { $outputFile.Dispose() }
    } finally { $inputFile.Dispose() }
}

function Invoke-ArchivePatch($Action, $Root, $Profile, $PayloadPath) {
    $archive = Get-ChildPath $Root 'resources/app.asar'
    $backup = Get-ChildPath $Root '.bitburner-ja-backup/original-27027206.asar'
    $original = $Profile.hashes.'resources/app.asar'
    $patched = $Profile.patchedSha256
    if ($Profile.buildId -ne '27027206' -or $Profile.target -ne 'resources/app.asar' -or
        $original -notmatch '^[a-f0-9]{64}$' -or $patched -notmatch '^[a-f0-9]{64}$') { throw 'Invalid archive profile.' }
    $manifest = Assert-SafePath (Join-Path (Split-Path (Split-Path $Root -Parent) -Parent) 'appmanifest_1812820.acf')
    $acf = Get-Content -LiteralPath $manifest -Raw -Encoding UTF8
    if ($acf -notmatch '"appid"\s+"1812820"' -or $acf -notmatch '"buildid"\s+"27027206"' -or
        (Get-Sha (Get-ChildPath $Root 'bitburner.exe')) -ne $Profile.hashes.'bitburner.exe') { throw 'Expected Windows Steam 3.0.2 build 27027206.' }
    $current = Get-Sha $archive
    if ($current -notin @($original, $patched) -and $current -notin $Profile.upgradeFromSha256) { throw 'Unknown app.asar. Steam update or another mod detected.' }
    if ((Test-Path -LiteralPath $backup) -and (Get-Sha $backup) -ne $original) { throw 'Backup hash mismatch.' }
    if ($current -ne $original -and !(Test-Path -LiteralPath $backup)) { throw 'Original archive backup missing. Use Steam file verification.' }
    if ($Action -eq 'status') {
        if ($current -eq $patched) { return 'Applied' }
        if ($current -in $Profile.upgradeFromSha256) { return 'Compatible (upgrade available)' }
        return 'Compatible (not applied)'
    }
    Assert-Stopped
    $install = $Action -eq 'apply'
    if ($install -and $current -eq $patched) { return 'Already applied' }
    if (!$install -and $current -eq $original) { return 'Already restored' }
    $dir = Split-Path $backup -Parent
    $null = [IO.Directory]::CreateDirectory($dir)
    $lock = [IO.File]::Open((Get-ChildPath $Root '.bitburner-ja-backup/archive.lock'), 'OpenOrCreate', 'Write', 'None')
    $temp = $archive + '.' + [guid]::NewGuid().ToString('N') + '.tmp'
    try {
        if ($install) {
            $payload = [IO.File]::ReadAllBytes($PayloadPath)
            if ((Get-BytesSha $payload) -ne $Profile.payloadSha256) { throw 'Distribution resource corrupted.' }
            if ($current -eq $original -and !(Test-Path -LiteralPath $backup)) {
                [IO.File]::Copy($archive, $temp)
                if ((Get-Sha $temp) -ne $original) { throw 'Backup verification failed.' }
                [IO.File]::Move($temp, $backup)
            }
            Write-TranslatedArchive $backup $temp $payload
            $expected = $patched
        } else {
            [IO.File]::Copy($backup, $temp)
            $expected = $original
        }
        if ((Get-Sha $temp) -ne $expected) { throw 'Archive verification failed before replacement.' }
        Assert-Stopped
        if ((Get-Sha $archive) -ne $current) { throw 'Steam archive changed during patching.' }
        [IO.File]::Replace($temp, $archive, [System.Management.Automation.Language.NullString]::Value)
        if ((Get-Sha $archive) -ne $expected) { throw 'Archive verification failed after replacement.' }
        if ($install) { return 'Applied and verified' }
        return 'Restored (backup retained)'
    } finally {
        $lock.Dispose()
        if ([IO.File]::Exists($temp)) { [IO.File]::Delete($temp) }
    }
}
