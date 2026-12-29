$ErrorActionPreference = 'Stop'
Write-Host 'Bitburner JA 0.5.0 preview / Windows Steam 3.0.2'
Write-Host '1: Check / 2: Apply / 3: Remove / 4: Recover'
$choice = Read-Host 'Select (1-4)'
$actions = @{ '1'='status'; '2'='apply'; '3'='remove'; '4'='recover' }
if (-not $actions.ContainsKey($choice)) { throw 'Invalid selection.' }
$game = Read-Host 'Bitburner folder (Enter = detect Steam)'
& (Join-Path $PSScriptRoot 'patch.ps1') -Action $actions[$choice] -GamePath $game
