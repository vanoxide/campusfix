@echo off
title CampusFix
cd /d "%~dp0"

rem 1) Check that Node.js is installed
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

rem 2) Install the packages the first time
if not exist node_modules (
  echo Installing packages, please wait...
  call npm ci --omit=dev
  if errorlevel 1 (
    echo Installing the packages failed.
    pause
    exit /b 1
  )
)

rem 3) Open the browser and start the server.
rem    The first start creates .env with the admin password (shown below).
echo Starting CampusFix at http://localhost:3000  (close this window or press Ctrl+C to stop)
start "" /min cmd /c "timeout /t 2 >nul & start http://localhost:3000"
node server.js
pause
