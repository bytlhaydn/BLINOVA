
@echo off
setlocal
title BLINOVA System Launcher
color 0B

cd /d "%~dp0"

echo ==================================================
echo.
echo          B L I N O V A
echo          IoT Control Center v1.0
echo.
echo ==================================================

echo.
echo [1/4] Starting MQTT TLS Broker...

call :check_port 8883
if errorlevel 1 (
    start "BLINOVA - MQTT Broker" /D "%~dp0" cmd /k ""C:\Program Files\mosquitto\mosquitto.exe" -c "%~dp0broker\mosquitto.conf" -v"
) else (
    echo Port 8883 already in use. Skipping startup.
)

call :wait_port 8883
if errorlevel 1 goto failed

echo.
echo [2/4] Starting FastAPI Backend...

call :check_port 8000
if errorlevel 1 (
    start "BLINOVA - Backend" /D "%~dp0" cmd /k python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
) else (
    echo Port 8000 already in use. Skipping startup.
)

call :wait_port 8000
if errorlevel 1 goto failed

echo.
echo [3/4] Starting Next.js Frontend...

call :check_port 3000
if errorlevel 1 (
    start "BLINOVA - Frontend" /D "%~dp0frontend" cmd /k npm run dev -- --hostname 127.0.0.1
) else (
    echo Port 3000 already in use. Skipping startup.
)

call :wait_port 3000
if errorlevel 1 goto failed

echo.
echo [4/4] Checking Control Center...

curl.exe --fail --silent --max-time 60 http://127.0.0.1:8000/ >nul
if errorlevel 1 goto failed

curl.exe --fail --silent --max-time 60 http://127.0.0.1:3000/ >nul
if errorlevel 1 goto failed

start "" "http://127.0.0.1:3000"

echo.
echo ==================================================
echo          BLINOVA SERVICES AVAILABLE
echo ==================================================
echo.
echo MQTT Port : 8883
echo Backend   : 8000
echo Frontend  : 3000
echo.
echo Keep the service windows running.
echo Check the dashboard for live device status.
echo.
pause
exit /b 0

:check_port
netstat -ano -p tcp | findstr /R /C:":%1 .*LISTENING" >nul
exit /b %errorlevel%

:wait_port
for /L %%i in (1,1,60) do (
    call :check_port %1
    if not errorlevel 1 (
        echo [OK] Port %1 is listening.
        exit /b 0
    )
    timeout /t 1 /nobreak >nul
)
echo [ERROR] Port %1 did not become available.
exit /b 1

:failed
echo.
echo [ERROR] BLINOVA startup failed.
echo Check the service windows for details.
pause
exit /b 1
