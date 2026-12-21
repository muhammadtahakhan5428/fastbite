<#
.SYNOPSIS
Start the local portable MariaDB server used for the FastBite contact database on Windows.

.DESCRIPTION
Starts `mariadbd.exe` in the background using the `my.ini` created for local development,
waits for TCP port 3306 to accept connections, and prints the result. The script is
idempotent: if something is already listening on port 3306, it exits successfully.

.EXAMPLE
powershell -ExecutionPolicy Bypass -File backend\scripts\start_local_mysql.ps1
#>
param(
    [string]$BaseDir = (Join-Path $env:LOCALAPPDATA "fastbite"),
    [string]$MariadbDir = ""
)

$ErrorActionPreference = "Stop"

$HomeDir = $BaseDir
if (-not $MariadbDir) {
    $MariadbDir = Join-Path $HomeDir "mariadb\mariadb-11.4.2-winx64"
}

$daemon = Join-Path $MariadbDir "bin\mariadbd.exe"
$config = Join-Path $HomeDir "my.ini"

if (-not (Test-Path $daemon)) {
    throw "mariadbd.exe not found at $daemon. Install portable MariaDB or pass -MariadbDir."
}
if (-not (Test-Path $config)) {
    throw "MariaDB config not found at $config. Create my.ini or pass -BaseDir."
}

$listening = Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue
if ($listening) {
    Write-Host "MariaDB is already listening on 127.0.0.1:3306."
    exit 0
}

$outLog = Join-Path $HomeDir "mariadb.out.log"
$errLog = Join-Path $HomeDir "mariadb.err.log"
Start-Process -FilePath $daemon -ArgumentList "--defaults-file=$config" `
    -RedirectStandardOutput $outLog -RedirectStandardError $errLog -WindowStyle Hidden | Out-Null

for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Milliseconds 500
    if (Get-NetTCPConnection -LocalPort 3306 -State Listen -ErrorAction SilentlyContinue) {
        Write-Host "MariaDB started on 127.0.0.1:3306."
        exit 0
    }
}

$tail = Get-Content $errLog -Tail 20 -ErrorAction SilentlyContinue
throw "MariaDB did not start on port 3306. Check $errLog.`n$tail"
