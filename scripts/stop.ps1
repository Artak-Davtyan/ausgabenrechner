# Beendet Backend und Frontend, die mit start.ps1 gestartet wurden, und stoppt die Datenbank.
# Die Daten bleiben erhalten.

$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$pidFile = Join-Path $root '.laufende-prozesse'

if (Test-Path $pidFile) {
    foreach ($id in Get-Content $pidFile) {
        if ($id) {
            # /T beendet auch Java bzw. Node, die im Fenster laufen
            cmd /c "taskkill /T /F /PID $id >nul 2>&1"
        }
    }
    Remove-Item $pidFile
    Write-Host 'Backend und Frontend beendet.'
} else {
    Write-Host 'Backend und Frontend waren nicht ueber start.cmd gestartet.'
}

docker compose stop
Write-Host 'Datenbank gestoppt. Die Daten bleiben erhalten.' -ForegroundColor Green
