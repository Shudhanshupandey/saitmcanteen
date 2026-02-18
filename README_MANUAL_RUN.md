# How to Run the Project Manually

You can run the project in two ways: **Automatic** (recommended) or **Manual**.

## 1. Automatic Method (Recommended)
This method launches all necessary services (User App, Admin App, Socket Server) in separate windows.

**Using Command Prompt:**
Double-click `start_project.bat` in the root folder.

**Using PowerShell:**
Run the following command in the root folder:
```powershell
.\start_project.ps1
```

## 2. Manual Method
If you prefer to run services individually, follow these steps in separate terminal windows.

### Step 1: Build the Database Package
Required before starting any app.
```bash
cd packages/db
npm run build
cd ../..
```

### Step 2: Start the Socket Server (Port 3001)
Handles real-time updates.
```bash
cd saitm-canteen
npm run server
```

### Step 3: Start the User App (Port 3000)
The main canteen application.
```bash
cd saitm-canteen
npm run dev
```
*Access at: http://localhost:3000*

### Step 4: Start the Admin App (Port 3002)
The dashboard for managing orders.
```bash
cd admin-app
npm run dev
```
*Access at: http://localhost:3002*

## Troubleshooting
- **Port In Use**: If you see an error like `EADDRINUSE`, user `CTRL + C` to stop the running process or close the terminal window using that port.
- **Database Connection**: Ensure your `.env` file in `saitm-canteen` and `admin-app` contains the correct `MONGODB_URI`.
