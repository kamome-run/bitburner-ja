[CmdletBinding()]
param([ValidateSet('status','apply','remove','recover')][string]$Action = 'status', [string]$GamePath)
$ErrorActionPreference = 'Stop'
Import-Module (Join-Path $PSScriptRoot 'PatchCore.psm1') -Force
$logDirectory = Join-Path $env:LOCALAPPDATA 'BitburnerJa/logs'
$null = New-Item -ItemType Directory -Path $logDirectory -Force
$log = Join-Path $logDirectory ('patch-' + (Get-Date -Format 'yyyyMMdd') + '.log')
try {
    $base = Split-Path $PSScriptRoot -Parent
    foreach ($member in @('dist/profile.json','dist/bitburner-ja.runtime.js')) {
        if (!(Test-Path -LiteralPath (Join-Path $base $member) -PathType Leaf)) {
            throw "Missing $member. Download bitburner-ja-0.4.0-preview.zip from https://github.com/kamome-run/bitburner-ja/releases and extract all files."
        }
    }
    if (-not $GamePath) {
        $games = @(Find-Bitburner)
        if ($games.Count -eq 0) { throw 'Bitburner was not detected. Run Start.cmd again and enter the game folder at the Bitburner folder prompt.' }
        if ($games.Count -gt 1) { throw ('Multiple Bitburner folders detected. Run Start.cmd again and enter one folder explicitly: ' + ($games -join ' | ')) }
        $GamePath = $games[0]
    }
    $result = Invoke-BitburnerPatch -Action $Action -GamePath $GamePath -ProfilePath (Join-Path $base 'dist/profile.json') -PayloadPath (Join-Path $base 'dist/bitburner-ja.runtime.js')
    Write-Output $result
    Add-Content -LiteralPath $log -Value ("$(Get-Date -Format o) $Action : $result") -Encoding UTF8
    exit 0
} catch {
    Add-Content -LiteralPath $log -Value ("$(Get-Date -Format o) $Action : ERROR $_") -Encoding UTF8
    Write-Error $_ -ErrorAction Continue
    exit 1
}
