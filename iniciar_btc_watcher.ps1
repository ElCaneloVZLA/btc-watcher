[CmdletBinding()]
param(
    [int]$Port = 8789,
    [switch]$NoBrowser,
    [switch]$NoPopup,
    [switch]$Stop
)

try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
$OutputEncoding = [System.Text.Encoding]::UTF8
$ProgressPreference = "SilentlyContinue"
$ErrorActionPreference = "Stop"

$ProjectRoot = $PSScriptRoot
$Url = "http://localhost:$Port"
$HealthUrl = "http://127.0.0.1:$Port/api/health"
$LogOut = Join-Path $env:TEMP "btc_watcher_$Port.stdout.log"
$LogErr = Join-Path $env:TEMP "btc_watcher_$Port.stderr.log"

function Show-ErrorNotice {
    param([string]$Message)
    Write-Host ""
    Write-Host "[ERROR] $Message" -ForegroundColor Red
    if (-not $NoPopup) {
        try {
            $shell = New-Object -ComObject WScript.Shell
            [void]$shell.Popup($Message, 30, "BTC Watcher — Error al abrir", 48)
        } catch {
        }
    }
}

function Test-BtcWatcherReady {
    $response = $null
    $reader = $null
    try {
        $request = [System.Net.HttpWebRequest]::Create($HealthUrl)
        $request.Method = "GET"
        $request.Timeout = 2000
        $request.ReadWriteTimeout = 2000
        $request.Proxy = [System.Net.GlobalProxySelection]::GetEmptyWebProxy()
        $response = $request.GetResponse()
        $reader = New-Object System.IO.StreamReader($response.GetResponseStream(), [System.Text.Encoding]::UTF8)
        $body = $reader.ReadToEnd()
        if ([string]::IsNullOrWhiteSpace($body)) {
            return $false
        }
        $payload = $body | ConvertFrom-Json
        return ($null -ne $payload -and $payload.status -eq "ok")
    } catch {
        return $false
    } finally {
        if ($reader) { $reader.Dispose() }
        if ($response) { $response.Close() }
    }
}

function Test-PortListening {
    $client = New-Object System.Net.Sockets.TcpClient
    try {
        $iar = $client.BeginConnect("127.0.0.1", $Port, $null, $null)
        $connected = $iar.AsyncWaitHandle.WaitOne(300, $false)
        if ($connected -and $client.Connected) {
            $client.EndConnect($iar)
            return $true
        }
        return $false
    } catch {
        return $false
    } finally {
        $client.Close()
    }
}

function Stop-BtcWatcherServer {
    $stopped = 0
    try {
        $procs = @(Get-CimInstance Win32_Process -Filter "Name = 'python.exe' OR Name = 'pythonw.exe'" | Where-Object {
            $_.CommandLine -like "*src.dashboard*" -and $_.CommandLine -like "*--port $Port*"
        })
        foreach ($p in $procs) {
            Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
            $stopped++
        }
    } catch {
    }
    return $stopped
}

function Open-DashboardInBrowser {
    param([string]$TargetUrl)

    $candidates = @()
    if ($env:ProgramFiles) {
        $candidates += (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe")
    }
    if (${env:ProgramFiles(x86)}) {
        $candidates += (Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe")
    }
    if ($env:LOCALAPPDATA) {
        $candidates += (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe")
    }

    $chromeExe = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if (-not $chromeExe) {
        $cmdChrome = Get-Command "chrome.exe" -ErrorAction SilentlyContinue
        if ($cmdChrome) {
            $chromeExe = $cmdChrome.Source
        }
    }

    if ($chromeExe) {
        Start-Process -FilePath $chromeExe -ArgumentList $TargetUrl | Out-Null
    } else {
        Start-Process -FilePath $TargetUrl | Out-Null
    }
}

# Modo -Stop: apagar el servidor local oculto en este puerto
if ($Stop) {
    $count = Stop-BtcWatcherServer
    if ($count -gt 0) {
        Write-Host "BTC Watcher detenido correctamente ($count proceso(s) cerrado(s))."
    } else {
        Write-Host "BTC Watcher ya estaba apagado en el puerto $Port."
    }
    exit 0
}

# 1. Verificar si BTC Watcher ya está encendido (evita duplicar servidores)
if (Test-BtcWatcherReady) {
    Write-Host "BTC Watcher ya está encendido en $Url."
    if (-not $NoBrowser) {
        Open-DashboardInBrowser -TargetUrl $Url
    }
    exit 0
}

# 2. Verificar si otro programa distinto ocupa el puerto
if (Test-PortListening) {
    Show-ErrorNotice "El puerto $Port ya está ocupado por otro programa que no es BTC Watcher. Cierra ese programa o intenta con otro puerto."
    exit 1
}

# 3. Asegurar el entorno virtual local (.venv)
$PythonExe = Join-Path $ProjectRoot ".venv\Scripts\python.exe"
$PipExe = Join-Path $ProjectRoot ".venv\Scripts\pip.exe"
$RequirementsFile = Join-Path $ProjectRoot "requirements.txt"

if (-not (Test-Path $PythonExe)) {
    $sysPython = Get-Command "python" -ErrorAction SilentlyContinue
    if (-not $sysPython) {
        Show-ErrorNotice "No se encontró Python instalado en esta PC. Instala Python 3.11+ y vuelve a intentarlo."
        exit 1
    }

    Push-Location $ProjectRoot
    try {
        $venvProc = Start-Process -FilePath $sysPython.Source -ArgumentList @("-m", "venv", ".venv") -WorkingDirectory $ProjectRoot -WindowStyle Hidden -PassThru
        $null = $venvProc.Handle
        $venvProc.WaitForExit()
        if ($venvProc.ExitCode -ne 0 -or -not (Test-Path $PythonExe)) {
            Show-ErrorNotice "No se pudo crear el entorno virtual local (.venv)."
            exit 1
        }
        $pipProc = Start-Process -FilePath $PipExe -ArgumentList @("install", "-r", "`"$RequirementsFile`"") -WorkingDirectory $ProjectRoot -WindowStyle Hidden -PassThru
        $null = $pipProc.Handle
        $pipProc.WaitForExit()
        if ($pipProc.ExitCode -ne 0) {
            Show-ErrorNotice "No se pudieron instalar las dependencias de requirements.txt."
            exit 1
        }
    } finally {
        Pop-Location
    }
}

# 4. Encender el servidor local en segundo plano sin ventana de consola
$serverArgs = @("-m", "src.dashboard", "--port", "$Port", "--no-browser")
$serverProc = $null

try {
    $serverProc = Start-Process -FilePath $PythonExe -ArgumentList $serverArgs -WorkingDirectory $ProjectRoot -WindowStyle Hidden -RedirectStandardOutput $LogOut -RedirectStandardError $LogErr -PassThru
    $null = $serverProc.Handle
} catch {
    Show-ErrorNotice "No se pudo iniciar el servidor local de BTC Watcher: $($_.Exception.Message)"
    exit 1
}

$ready = $false
$deadline = (Get-Date).AddSeconds(30)

while ((Get-Date) -lt $deadline) {
    if ($serverProc.HasExited) {
        break
    }
    if (Test-BtcWatcherReady) {
        $ready = $true
        break
    }
    Start-Sleep -Milliseconds 250
}

if (-not $ready) {
    if ($serverProc -and -not $serverProc.HasExited) {
        Stop-Process -Id $serverProc.Id -Force -ErrorAction SilentlyContinue
    }
    $exitDetail = if ($serverProc -and $serverProc.HasExited) { " (código de salida $($serverProc.ExitCode))" } else { " (tiempo de espera agotado)" }
    $errHint = ""
    if (Test-Path $LogErr) {
        $tail = (Get-Content $LogErr -Tail 3 -ErrorAction SilentlyContinue) -join " "
        if ($tail) { $errHint = "`nDetalle: $tail" }
    }
    Show-ErrorNotice "BTC Watcher no respondió a tiempo en $Url$exitDetail.$errHint"
    exit 1
}

Write-Host "BTC Watcher está listo en $Url."
if (-not $NoBrowser) {
    Open-DashboardInBrowser -TargetUrl $Url
}

exit 0
