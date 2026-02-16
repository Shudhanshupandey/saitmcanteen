@echo off
echo Starting SAITM Canteen Project...

:: 1. Build DB Package (just in case)
echo Building DB Package...
cd "packages/db"
call npm run build
cd ../..

:: 2. Run PowerShell Launcher
echo Launching services...
powershell -ExecutionPolicy Bypass -File "run-all.ps1"

echo.
echo ---------------------------------------------------
echo Services are starting in new windows.
echo Please wait a moment for them to initialize.
echo.
echo User App:  http://localhost:3000
echo Admin App: http://localhost:3002
echo Socket:    http://localhost:3001
echo ---------------------------------------------------
echo.
pause
