@echo off
title Audio Manager Launcher
cd /d "%~dp0"
set "EXE=node_modules\electron\dist\electron.exe"

if not exist "%EXE%" (
  echo [Audio Manager] Chua co Electron, dang cai dat...
  call npm.cmd install --no-audit --no-fund --foreground-scripts
  if not exist "%EXE%" (
    echo Dang tai Electron binary...
    powershell -NoProfile -ExecutionPolicy Bypass -Command ^
      "Invoke-WebRequest -Uri 'https://github.com/electron/electron/releases/download/v31.7.7/electron-v31.7.7-win32-x64.zip' -OutFile \"$env:TEMP\electron.zip\" -UseBasicParsing; Expand-Archive -Path \"$env:TEMP\electron.zip\" -DestinationPath 'node_modules\electron\dist' -Force; Set-Content -Path 'node_modules\electron\path.txt' -Value 'electron.exe'"
  )
)

if exist "%EXE%" (
  start "" /b "%EXE%" . "%*"
) else (
  npx --no-install electron . "%*"
)
