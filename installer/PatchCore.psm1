Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
$script:Utf8 = New-Object System.Text.UTF8Encoding($false)
$script:Target = 'resources/app/index.html'
$script:Payload = 'resources/app/dist/bitburner-ja.runtime.js'
$script:Marker = '<script defer src="dist/bitburner-ja.runtime.js" data-bitburner-ja="0.2.2"></script>'
$script:LegacyPayload = 'resources/app/bitburner-ja.runtime.js'
$script:LegacyMarker = '<script defer src="bitburner-ja.runtime.js" data-bitburner-ja="0.2.0"></script>'

function Get-Sha([string]$Path) { (Get-FileHash -LiteralPath $Path -Algorithm SHA256).Hash.ToLowerInvariant() }
function Get-BytesSha([byte[]]$Bytes) {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return ([BitConverter]::ToString($sha.ComputeHash($Bytes))).Replace('-', '').ToLowerInvariant() } finally { $sha.Dispose() }
}
function Get-PatchedHtml([string]$Path, [string]$Marker = $script:Marker) {
    $html = [IO.File]::ReadAllText($Path, $script:Utf8)
    if ([regex]::Matches($html, '</head>').Count -ne 1 -or $html.Contains('bitburner-ja.runtime.js')) { throw 'Unexpected HTML structure.' }
    return ,$script:Utf8.GetBytes($html.Replace('</head>', $Marker + '</head>'))
}
function Assert-SafePath([string]$Path) {
    $full = [IO.Path]::GetFullPath($Path)
    if ($full.StartsWith('\\')) { throw 'Network paths are not supported.' }
    $current = $full
    while ($current) {
        if (Test-Path -LiteralPath $current) {
            $item = Get-Item -LiteralPath $current -Force
            if (($item.Attributes -band [IO.FileAttributes]::ReparsePoint) -ne 0) { throw "Reparse point refused: $current" }
        }
        $parent = [IO.Path]::GetDirectoryName($current)
        if ($parent -eq $current) { break }
        $current = $parent
    }
    return $full
}
function Get-ChildPath([string]$Root, [string]$Relative) {
    if ([IO.Path]::IsPathRooted($Relative) -or $Relative -match '(^|[/\\])\.\.?([/\\]|$)|:') { throw 'Unsafe relative path.' }
    $full = [IO.Path]::GetFullPath((Join-Path $Root $Relative))
    if (-not $full.StartsWith($Root.TrimEnd('\') + '\', [StringComparison]::OrdinalIgnoreCase)) { throw 'Path escaped game root.' }
    Assert-SafePath $full
}
function Write-Atomic([string]$Path, [byte[]]$Bytes) {
    $null = Assert-SafePath $Path
    $temp = $Path + '.' + [Guid]::NewGuid().ToString('N') + '.tmp'
    try {
        $stream = New-Object IO.FileStream($temp, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
        try { $stream.Write($Bytes, 0, $Bytes.Length); $stream.Flush($true) } finally { $stream.Dispose() }
        if (Test-Path -LiteralPath $Path) { [IO.File]::Replace($temp, $Path, [System.Management.Automation.Language.NullString]::Value) }
        else { [IO.File]::Move($temp, $Path) }
    } finally { if (Test-Path -LiteralPath $temp) { [IO.File]::Delete($temp) } }
}
. (Join-Path $PSScriptRoot 'Archive.ps1')

# Read-only distribution files may be in OneDrive. Reparse checks still apply
# to the game, backup and temporary files, including their parent directories.
function Read-Profile([string]$Path) {
    $p = Get-Content -LiteralPath $Path -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($p.schema -eq 2 -and $p.appId -eq '1812820' -and $p.gameVersion -eq '3.0.2') { return $p }
    if ($p.schema -ne 1 -or $p.appId -ne '1812820' -or $p.target -ne $script:Target -or $p.payload -ne $script:Payload) { throw 'Invalid profile.' }
    if ($p.payloadSha256 -notmatch '^[a-f0-9]{64}$' -or @($p.hashes.PSObject.Properties).Count -eq 0) { throw 'Invalid profile hashes.' }
    foreach ($entry in $p.hashes.PSObject.Properties) { if ($entry.Value -notmatch '^[a-f0-9]{64}$') { throw 'Invalid SHA-256.' } }
    if ($p.PSObject.Properties.Name -contains 'upgradePayloadSha256') { foreach ($hash in @($p.upgradePayloadSha256)) { if ($hash -notmatch '^[a-f0-9]{64}$') { throw 'Invalid upgrade SHA-256.' } } }
    return $p
}
function Test-KnownPayload([string]$Hash, $Profile) {
    if ($Hash -eq $Profile.payloadSha256) { return $true }
    if ($Profile.PSObject.Properties.Name -contains 'upgradePayloadSha256') { return @($Profile.upgradePayloadSha256) -contains $Hash }
    return $false
}
function Assert-Stopped {
    if (Get-Process -Name 'bitburner' -ErrorAction SilentlyContinue) { throw 'Close Bitburner before patching.' }
}
function Assert-Compatible([string]$Root, $Profile, [switch]$IgnoreIndex) {
    $manifest = Assert-SafePath (Join-Path (Split-Path (Split-Path $Root -Parent) -Parent) 'appmanifest_1812820.acf')
    $acf = Get-Content -LiteralPath $manifest -Raw -Encoding UTF8
    if ($acf -notmatch ('"buildid"\s+"' + [regex]::Escape($Profile.buildId) + '"') -or $acf -notmatch '"appid"\s+"1812820"') { throw 'Unsupported Steam build ID.' }
    foreach ($entry in $Profile.hashes.PSObject.Properties) {
        if ($IgnoreIndex -and $entry.Name -eq $script:Target) { continue }
        $file = Get-ChildPath $Root $entry.Name
        if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing file: $($entry.Name)" }
        if ((Get-Sha $file) -ne $entry.Value) { throw "SHA-256 mismatch: $($entry.Name)" }
    }
}
function Get-State([string]$Root, $Profile) {
    $stateDir = Get-ChildPath $Root '.bitburner-ja-backup'
    $stateFile = Get-ChildPath $Root '.bitburner-ja-backup/state.json'
    if (-not (Test-Path -LiteralPath $stateFile)) { return $null }
    $s = Get-Content -LiteralPath $stateFile -Raw -Encoding UTF8 | ConvertFrom-Json
    if ($s.schema -ne 1 -or $s.originalSha -ne $Profile.hashes.($script:Target) -or $s.patchedSha -notmatch '^[a-f0-9]{64}$') { throw 'Invalid backup state. Preserve files and consult README.' }
    $backup = Get-ChildPath $Root '.bitburner-ja-backup/original.html'
    if ((Get-Sha $backup) -ne $s.originalSha) { throw 'Backup SHA-256 mismatch. Refusing restore.' }
    $target = Get-ChildPath $Root $script:Target
    $payload = Get-ChildPath $Root $script:Payload
    $legacyPayload = Get-ChildPath $Root $script:LegacyPayload
    $legacyHash = Get-BytesSha (Get-PatchedHtml $backup $script:LegacyMarker)
    $currentHash = Get-Sha $target
    Add-Member -InputObject $s -NotePropertyName legacy -NotePropertyValue $false -Force
    Add-Member -InputObject $s -NotePropertyName upgrade -NotePropertyValue ($s.payloadSha -ne $Profile.payloadSha256) -Force
    if (Test-Path -LiteralPath $legacyPayload) {
        if ((Test-Path -LiteralPath $payload) -or $s.patchedSha -ne $legacyHash -or -not (Test-KnownPayload $s.payloadSha $Profile) -or (Get-Sha $legacyPayload) -ne $s.payloadSha -or ($currentHash -ne $s.originalSha -and $currentHash -ne $legacyHash)) { throw 'Legacy patch files changed or conflict. Migration refused.' }
        $s.legacy = $true
        return $s
    }
    # An inactive, verified backup can be reused after an older release removed
    # its patch. Never migrate an active old payload or an unknown HTML file.
    if ((Get-Sha $target) -eq $s.originalSha -and -not (Test-Path -LiteralPath $payload)) {
        return [pscustomobject]@{ schema = 1; originalSha = $s.originalSha; patchedSha = (Get-BytesSha (Get-PatchedHtml $backup)); payloadSha = $Profile.payloadSha256; legacy = $false; upgrade = $false }
    }
    if (-not (Test-KnownPayload $s.payloadSha $Profile)) { throw 'Different patch release is active. Remove it with its original installer first.' }
    if ((Get-BytesSha (Get-PatchedHtml $backup)) -ne $s.patchedSha) { throw 'Backup state patched hash is invalid.' }
    return $s
}
function Restore-Checked([string]$Root, $Profile, $State) {
    $target = Get-ChildPath $Root $script:Target
    $payload = Get-ChildPath $Root $script:Payload
    if ($State.legacy) { $payload = Get-ChildPath $Root $script:LegacyPayload }
    # Preflight every affected file before making any change. Steam updates are never overwritten.
    $current = Get-Sha $target
    if ($current -ne $State.originalSha -and $current -ne $State.patchedSha) { throw 'Game HTML changed after patching. Restore refused; use Steam verification.' }
    if ((Test-Path -LiteralPath $payload) -and (Get-Sha $payload) -ne $State.payloadSha) { throw 'Translation resource changed. Restore refused.' }
    $backup = Get-ChildPath $Root '.bitburner-ja-backup/original.html'
    if ((Get-Sha $backup) -ne $State.originalSha) { throw 'Backup corrupted.' }
    Write-Atomic $target ([IO.File]::ReadAllBytes($backup))
    if ((Get-Sha $target) -ne $State.originalSha) { throw 'Restore verification failed.' }
    if (Test-Path -LiteralPath $payload) { [IO.File]::Delete($payload) }
}
function Invoke-BitburnerPatch {
    [CmdletBinding()]
    param([Parameter(Mandatory)][ValidateSet('status','apply','remove','recover')][string]$Action,
          [Parameter(Mandatory)][string]$GamePath, [Parameter(Mandatory)][string]$ProfilePath,
          [Parameter(Mandatory)][string]$PayloadPath, [switch]$TestFailAfterPayload, [switch]$TestFailAfterHtml)
    $root = (Assert-SafePath $GamePath).TrimEnd('\')
    if (-not (Test-Path -LiteralPath $root -PathType Container)) { throw 'Game folder does not exist.' }
    $profile = Read-Profile $ProfilePath
    if ($profile.schema -eq 2) { return Invoke-ArchivePatch $Action $root $profile $PayloadPath }
    $target = Get-ChildPath $root $script:Target
    $payload = Get-ChildPath $root $script:Payload
    $stateDir = Get-ChildPath $root '.bitburner-ja-backup'
    if ($Action -eq 'status') {
        Assert-Compatible $root $profile -IgnoreIndex
        $s = Get-State $root $profile
        if ($null -ne $s -and $s.legacy) { return 'Legacy loader detected: run apply to migrate to dist (game not yet verified)' }
        if ($null -ne $s -and $s.upgrade -and (Get-Sha $target) -eq $s.patchedSha -and (Test-Path -LiteralPath $payload) -and (Get-Sha $payload) -eq $s.payloadSha) { return 'Known older translation: run apply to update (backup retained)' }
        if ($null -ne $s -and (Get-Sha $target) -eq $s.patchedSha -and (Test-Path -LiteralPath $payload) -and (Get-Sha $payload) -eq $s.payloadSha) { return 'Applied' }
        if ($null -ne $s -and ((Get-Sha $target) -ne $s.originalSha -or (Test-Path -LiteralPath $payload))) { return 'Interrupted: run recover' }
        if ((Get-Sha $target) -ne $profile.hashes.($script:Target)) { throw 'HTML hash mismatch.' }
        if (Test-Path -LiteralPath $payload) { throw 'Unmanaged translation resource exists.' }
        return 'Compatible (not applied)'
    }
    Assert-Stopped
    if ($Action -eq 'apply') { Assert-Compatible $root $profile -IgnoreIndex }
    if (-not (Test-Path -LiteralPath $stateDir)) { $null = New-Item -ItemType Directory -Path $stateDir }
    $lockPath = Get-ChildPath $root '.bitburner-ja-backup/lock'
    $lock = New-Object IO.FileStream($lockPath, [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None)
    try {
        $state = Get-State $root $profile
        if ($Action -eq 'remove' -or $Action -eq 'recover') {
            if ($null -eq $state) { throw 'No verified backup found.' }
            Restore-Checked $root $profile $state
            return 'Restored (backup retained)'
        }
        Assert-Compatible $root $profile -IgnoreIndex
        if ($null -ne $state -and ($state.legacy -or $state.upgrade)) {
            # Preflight the new package before removing the legacy loader.
            if ((Get-Sha $PayloadPath) -ne $profile.payloadSha256) { throw 'Distribution resource corrupted.' }
            Restore-Checked $root $profile $state
            $state = $null
        }
        $legacyPayload = Get-ChildPath $root $script:LegacyPayload
        if (Test-Path -LiteralPath $legacyPayload) { throw 'Unmanaged legacy translation resource exists.' }
        if ($null -ne $state) {
            if ((Get-Sha $target) -eq $state.patchedSha -and (Test-Path -LiteralPath $payload) -and (Get-Sha $payload) -eq $state.payloadSha) { return 'Already applied' }
            if ((Get-Sha $target) -ne $state.originalSha -or (Test-Path -LiteralPath $payload)) { throw 'Interrupted state: run recover first.' }
        }
        Assert-Compatible $root $profile
        if (Test-Path -LiteralPath $payload) { throw 'Unmanaged translation resource exists.' }
        if ((Get-Sha $PayloadPath) -ne $profile.payloadSha256) { throw 'Distribution resource corrupted.' }
        $patched = Get-PatchedHtml $target
        $patchedSha = Get-BytesSha $patched
        $backup = Get-ChildPath $root '.bitburner-ja-backup/original.html'
        if (-not (Test-Path -LiteralPath $backup)) { Write-Atomic $backup ([IO.File]::ReadAllBytes($target)) }
        if ((Get-Sha $backup) -ne $profile.hashes.($script:Target)) { throw 'Existing backup is not the original. Refusing overwrite.' }
        $state = @{ schema = 1; originalSha = $profile.hashes.($script:Target); patchedSha = $patchedSha; payloadSha = $profile.payloadSha256; legacy = $false; upgrade = $false }
        $statePath = Get-ChildPath $root '.bitburner-ja-backup/state.json'
        Write-Atomic $statePath ($script:Utf8.GetBytes(($state | ConvertTo-Json)))
        try {
            Write-Atomic $payload ([IO.File]::ReadAllBytes($PayloadPath))
            if ($TestFailAfterPayload) { throw 'Injected test failure' }
            Write-Atomic $target $patched
            if ($TestFailAfterHtml) { throw 'Injected post-HTML test failure' }
            Assert-Compatible $root $profile -IgnoreIndex
            if ((Get-Sha $target) -ne $state.patchedSha -or (Get-Sha $payload) -ne $state.payloadSha) { throw 'Post-install verification failed.' }
        } catch {
            $reason = $_
            try { Restore-Checked $root $profile $state } catch { throw "Rollback failed. Preserve backup and run recover: $_. Original error: $reason" }
            throw "Rolled back: $reason"
        }
        return 'Applied and verified'
    } finally { $lock.Dispose() }
}

function Find-Bitburner {
    param([string[]]$SteamRoots)
    $roots = @($SteamRoots)
    if (-not $PSBoundParameters.ContainsKey('SteamRoots')) {
        $roots = @()
        foreach ($key in @('HKCU:\Software\Valve\Steam','HKLM:\SOFTWARE\Valve\Steam','HKLM:\SOFTWARE\WOW6432Node\Valve\Steam')) {
            $registry = Get-ItemProperty $key -ErrorAction SilentlyContinue
            if (-not $registry) { continue }
            foreach ($property in @('SteamPath','InstallPath')) {
                if ($registry.PSObject.Properties.Name -contains $property) { $roots += [string]$registry.$property }
            }
        }
        foreach ($programFiles in @(${env:ProgramFiles(x86)}, $env:ProgramFiles)) {
            if ($programFiles) { $roots += Join-Path $programFiles 'Steam' }
        }
    }
    $libraries = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($steam in $roots) {
        if (-not $steam -or -not (Test-Path -LiteralPath $steam -PathType Container)) { continue }
        $null = $libraries.Add((Assert-SafePath $steam).TrimEnd('\'))
    }
    # Snapshot roots before adding entries discovered in libraryfolders.vdf.
    foreach ($steam in @($libraries | ForEach-Object { $_ })) {
        $vdf = Join-Path $steam 'steamapps/libraryfolders.vdf'
        if (Test-Path -LiteralPath $vdf) {
            foreach ($match in [regex]::Matches((Get-Content -LiteralPath $vdf -Raw -Encoding UTF8), '"path"\s+"([^"]+)"')) {
                $library = $match.Groups[1].Value.Replace('\\', '\')
                if (Test-Path -LiteralPath $library -PathType Container) { $null = $libraries.Add((Assert-SafePath $library).TrimEnd('\')) }
            }
        }
    }
    $found = [Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
    foreach ($library in $libraries) {
        $manifest = Join-Path $library 'steamapps/appmanifest_1812820.acf'
        if (-not (Test-Path -LiteralPath $manifest)) { continue }
        $acf = Get-Content -LiteralPath $manifest -Raw -Encoding UTF8
        if ($acf -notmatch '"appid"\s+"1812820"') { continue }
        $match = [regex]::Match($acf, '"installdir"\s+"([^"/\\]+)"')
        if ($match.Success -and $match.Groups[1].Value -notin @('.', '..')) {
            $candidate = Join-Path $library ('steamapps/common/' + $match.Groups[1].Value)
            if (Test-Path -LiteralPath $candidate -PathType Container) { $null = $found.Add((Assert-SafePath $candidate).TrimEnd('\')) }
        }
    }
    foreach ($candidate in $found) { Write-Output $candidate }
}
Export-ModuleMember -Function Invoke-BitburnerPatch, Find-Bitburner
