# Startet den Ausgabenrechner lokal: Datenbank, Backend und Frontend.
# Aufruf: Doppelklick auf start.cmd oder in PowerShell .\scripts\start.ps1
# Beenden: stop.cmd bzw. .\scripts\stop.ps1

$root = Split-Path $PSScriptRoot -Parent
Set-Location $root
$pidFile = Join-Path $root '.laufende-prozesse'

function Test-Port([int] $port) {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $client.Connect('localhost', $port)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

function Wait-Port([int] $port, [string] $name, [int] $seconds) {
    Write-Host "Warte auf $name ..." -NoNewline
    for ($i = 0; $i -lt $seconds; $i++) {
        if (Test-Port $port) {
            Write-Host ' bereit.' -ForegroundColor Green
            return
        }
        Start-Sleep -Seconds 1
        Write-Host '.' -NoNewline
    }
    Stop-WithMessage "$name ist nach $seconds Sekunden nicht erreichbar. Schau in das Fenster von $name."
}

function Test-Docker {
    # ueber cmd, damit Fehlermeldungen von Docker das Skript nicht abbrechen
    cmd /c 'docker info >nul 2>&1'
    return $LASTEXITCODE -eq 0
}

function Stop-WithMessage([string] $message) {
    Write-Host ''
    Write-Host $message -ForegroundColor Red
    exit 1
}

# 1. Laeuft schon etwas?
if (Test-Path $pidFile) {
    Stop-WithMessage 'Der Ausgabenrechner laeuft anscheinend schon. Erst stop.cmd ausfuehren.'
}
if (Test-Port 8080) {
    $owner = Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue |
        Select-Object -First 1 |
        ForEach-Object { (Get-Process -Id $_.OwningProcess -ErrorAction SilentlyContinue).ProcessName }
    Stop-WithMessage "Port 8080 ist belegt (Programm: $owner). Bitte das Programm schliessen und neu starten."
}
if (Test-Port 5173) {
    Stop-WithMessage 'Port 5173 ist belegt. Laeuft das Frontend schon in einem anderen Fenster?'
}

# 2. Docker starten, falls noetig
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
    Stop-WithMessage 'Docker ist nicht installiert.'
}
if (-not (Test-Docker)) {
    $dockerDesktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
    if (-not (Test-Path $dockerDesktop)) {
        Stop-WithMessage 'Docker laeuft nicht und Docker Desktop wurde nicht gefunden. Bitte Docker Desktop starten.'
    }
    Write-Host 'Starte Docker Desktop ...' -NoNewline
    Start-Process $dockerDesktop
    for ($i = 0; $i -lt 120; $i++) {
        Start-Sleep -Seconds 2
        Write-Host '.' -NoNewline
        if (Test-Docker) { break }
    }
    Write-Host ''
    if (-not (Test-Docker)) {
        Stop-WithMessage 'Docker ist nach 4 Minuten noch nicht bereit. Bitte Docker Desktop pruefen.'
    }
}

# 3. Datenbank
Write-Host 'Starte Datenbank ...'
docker compose up -d --wait
if ($LASTEXITCODE -ne 0) {
    Stop-WithMessage 'Die Datenbank konnte nicht gestartet werden.'
}

# 4. Backend in eigenem Fenster
$backend = Start-Process powershell -PassThru -ArgumentList @(
    '-NoExit', '-Command',
    "`$Host.UI.RawUI.WindowTitle = 'Ausgabenrechner Backend'; Set-Location '$root\backend'; .\mvnw.cmd spring-boot:run"
)

# 5. Frontend: Pakete nur installieren, wenn sie fehlen oder package-lock.json neuer ist
$frontend = Join-Path $root 'frontend'
$installed = Join-Path $frontend 'node_modules\.package-lock.json'
$lock = Join-Path $frontend 'package-lock.json'
if (-not (Test-Path $installed) -or (Get-Item $lock).LastWriteTime -gt (Get-Item $installed).LastWriteTime) {
    Write-Host 'Installiere Frontend-Pakete ...'
    Push-Location $frontend
    npm.cmd install
    $npmExit = $LASTEXITCODE
    Pop-Location
    if ($npmExit -ne 0) {
        Stop-Process -Id $backend.Id -ErrorAction SilentlyContinue
        Stop-WithMessage 'npm install ist fehlgeschlagen.'
    }
}
$vite = Start-Process powershell -PassThru -ArgumentList @(
    '-NoExit', '-Command',
    "`$Host.UI.RawUI.WindowTitle = 'Ausgabenrechner Frontend'; Set-Location '$frontend'; npm.cmd run dev"
)

# Prozess-IDs merken, damit stop.ps1 die Fenster wieder schliessen kann
"$($backend.Id)`n$($vite.Id)" | Set-Content $pidFile

# 6. Warten und Browser oeffnen
Wait-Port 8080 'Backend' 180
Wait-Port 5173 'Frontend' 60
Start-Process 'http://localhost:5173'

Write-Host ''
Write-Host 'Der Ausgabenrechner laeuft unter http://localhost:5173' -ForegroundColor Green
Write-Host 'Zum Beenden stop.cmd ausfuehren.'
