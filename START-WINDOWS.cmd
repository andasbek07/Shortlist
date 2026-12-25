@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  echo Install Node.js 24 LTS with npm, then open this launcher again.
  pause
  exit /b 1
)
if not exist "node_modules\.package-lock.json" (
  echo Installing dependencies for the first run. Internet is required.
  call npm ci --no-audit --no-fund
  if errorlevel 1 (
    echo Installation failed. Check your connection and run npm ci in this folder.
    pause
    exit /b 1
  )
)
echo When the server is ready, open the URL printed below in your browser.
call npm start
if errorlevel 1 pause
