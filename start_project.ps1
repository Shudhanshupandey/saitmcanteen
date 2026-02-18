
Write-Host "Starting SAITM Canteen Project..." -ForegroundColor Green

# 1. Build DB Package
Write-Host "Building DB Package..." -ForegroundColor Yellow
Set-Location "packages/db"
npm run build
if ($LASTEXITCODE -ne 0) {
    Write-Error "DB Build Failed!"
    exit 1
}
Set-Location "../.."

# 2. Run Launcher
Write-Host "Launching services..." -ForegroundColor Yellow
if (Test-Path "run-all.ps1") {
    powershell -ExecutionPolicy Bypass -File "run-all.ps1"
} else {
    Write-Error "run-all.ps1 not found!"
    exit 1
}

Write-Host "---------------------------------------------------" -ForegroundColor Cyan
Write-Host "Services are starting in new windows."
Write-Host "User App:  http://localhost:3000"
Write-Host "Admin App: http://localhost:3002"
Write-Host "Socket:    http://localhost:3001"
Write-Host "---------------------------------------------------" -ForegroundColor Cyan
