Write-Host "Starting SAITM Canteen System..." -ForegroundColor Green

# 1. Start Socket Server (Port 3001)
Write-Host "Launching Socket Server..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'saitm-canteen'; npm run server"

# 2. Start User App (Port 3000)
Write-Host "Launching User App..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'saitm-canteen'; npm run dev"

# 3. Start Admin App (Port 3002)
Write-Host "Launching Admin App..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'admin-app'; npm run dev"

Write-Host "---------------------------------------------------" -ForegroundColor Cyan
Write-Host "✅ All services are starting up in new windows." -ForegroundColor Green
Write-Host "   - User App:    http://localhost:3000"
Write-Host "   - Socket Srv:  http://localhost:3001"
Write-Host "   - Admin App:   http://localhost:3002"
Write-Host "---------------------------------------------------" -ForegroundColor Cyan
