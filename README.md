# SAITM Canteen Automation System

A modern food ordering and automation system for SAITM Canteen, featuring a real-time chatbot, admin dashboard, and wallet integration.

## 🚀 Status

Current Version: 1.0.0
Status: Active Development

## 🛠 Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend:** Next.js API Routes, Custom Node.js Server (Socket.IO)
- **Database:** MongoDB (via Mongoose)
- **Real-time:** Socket.IO
- **AI/LLM:** Groq SDK (Llama 3)
- **Authentication:** JWT, Bcryptjs
- **Styling:** Tailwind CSS, Lucide React

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [npm](https://www.npmjs.com/) (usually comes with Node.js)
- [MongoDB](https://www.mongodb.com/) (Local or Atlas URL)

## ⚙️ Installation

1.  **Clone the repository** (if applicable) or navigate to the project directory:
    ```bash
    cd saitm-canteen
    ```

2.  **Install dependencies:**
    ```bash
    npm install
    ```

## 🔐 Environment Configuration

1.  **Create your environment file:**
    Copy the example environment file to a new file named `.env`:
    ```bash
    cp .env.example .env
    ```
    *Note: On Windows Command Prompt, use `copy .env.example .env`*

2.  **Update `.env` with your credentials:**
    Open `.env` and fill in the following details:

    -   **MongoDB:**
        -   `MONGODB_URI`: Your MongoDB connection string.

    -   **Google Sheets (for menu/data sync):**
        -   `GOOGLE_SHEETS_CREDENTIALS`: Your service account JSON key (condensed into a single line string).
        -   `SPREADSHEET_ID`: The ID of your Google Sheet.

    -   **AI / LLM:**
        -   `GROQ_API_KEY`: API key from Groq for the chatbot functionality.

    -   **Admin Access:**
        -   `ADMIN_USERNAME`: Desired admin username.
        -   `ADMIN_PASSWORD`: Desired admin password.
        -   `JWT_SECRET`: A long, random string for security.

    -   **Payments:**
        -   `UPI_ID`: UPI ID for receiving payments.

    -   **Server Config:**
        -   `NEXT_PUBLIC_APP_URL`: `http://localhost:3000` (default)
        -   `NEXT_PUBLIC_SOCKET_URL`: `http://localhost:3001` (default)

## �‍♂️ Running the Project

### Development Mode (Recommended)

To run both the Next.js frontend/API and the Socket.IO server concurrently:

```bash
npm run dev:all
```

-   **Frontend:** Accessible at [http://localhost:3000](http://localhost:3000)
-   **Socket Server:** Runs on port 3001

### Running Services Separately

If you prefer to run them in separate terminals:

1.  **Terminal 1 (Frontend):**
    ```bash
    npm run dev
    ```
2.  **Terminal 2 (Socket Server):**
    ```bash
    npm run server
    ```

### Production

1.  **Build the application:**
    ```bash
    npm run build
    ```

2.  **Start the production server:**
    ```bash
    npm run start
    ```
    *Note: Ensure the custom socket server is also processed or started as needed for production environments, typically requiring a custom server entry point or separate process.*

## �️ Database Seeding

To populate your database with initial data (users, products, etc.):

```bash
npx tsx scripts/seed-mongodb.ts
```

## 🧪 Debugging & Scripts

The `scripts/` directory contains several utilities for debugging:

-   `scripts/debug-login.ts`: Test login flow.
-   `scripts/debug-order.ts`: Test order creation.
-   `scripts/test-auth.ts`: Verify authentication logic.

Run them using `npx tsx`:
```bash
npx tsx scripts/debug-login.ts
```

## � Project Structure

-   `src/app`: Next.js App Router pages and API routes.
-   `src/components`: Reusable UI components.
-   `src/lib`: Utility functions (DB connection, auth helpers, socket client).
-   `src/models`: Mongoose database schemas.
-   `server.ts`: Custom Socket.IO server entry point.
-   `scripts`: Automation and maintenance scripts.
