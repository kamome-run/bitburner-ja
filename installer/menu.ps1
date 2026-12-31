$ErrorActionPreference = 'Stop'
Write-Host 'Bitburner JA 0.6.1 preview / Windows Steam 3.0.2'
Write-Host '1 互換性を確認（Check）   2 パッチを適用・更新（Apply）'
Write-Host '3 パッチを解除（Remove） 4 バックアップから復元（Recover）'
Write-Host '5 Bitburner を通常起動'
Write-Host '6 Bitburner を起動し、起動時にすべてのスクリプトを停止する'
$choice = Read-Host '番号を選択（1～6）'
if ($choice -in @('5','6')) {
    Import-Module (Join-Path $PSScriptRoot 'PatchCore.psm1') -Force
    $games = @(Find-Bitburner)
    if ($games.Count -ne 1) { throw 'Steam のゲームフォルダーを特定できません。Steam から起動してください。' }
    $game = $games[0]
    $dist = Join-Path (Split-Path $PSScriptRoot -Parent) 'dist'
    $null = Invoke-BitburnerPatch -Action status -GamePath $game -ProfilePath (Join-Path $dist 'profile.json') -PayloadPath (Join-Path $dist 'bitburner-ja.runtime.js')
    if (Get-Process -Name bitburner -ErrorAction SilentlyContinue) { throw 'Bitburner を終了してから起動してください。' }
    $launch = @{ FilePath = Join-Path $game 'bitburner.exe'; WorkingDirectory = $game }
    if ($choice -eq '6') { $launch.ArgumentList = '--no-scripts' }
    Start-Process @launch
    return
}
$actions = @{ '1'='status'; '2'='apply'; '3'='remove'; '4'='recover' }
if (-not $actions.ContainsKey($choice)) { throw '1～6 の番号を選んでください。' }
$game = Read-Host 'Bitburner のフォルダー（空欄で Enter を押すと Steam から検索）'
& (Join-Path $PSScriptRoot 'patch.ps1') -Action $actions[$choice] -GamePath $game
