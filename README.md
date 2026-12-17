# VyaparLedger — Digital Inventory & Sales Management System

A full-stack inventory, billing/POS, customer management, and sales analytics web application built for small retail businesses and wholesalers using **React + Vite**, **Node.js + Express**, and **PostgreSQL**.

## Features

- **Authentication:** Secure login and registration with `bcryptjs` password hashing, JWT tokens, and `admin` / `staff` role support.
- **Business Dashboard:** Real-time KPIs (today's revenue, period revenue, inventory valuation, low-stock count), interactive revenue trend chart, best-selling products, recent transactions, and low-stock preview with `Today`, `Last 7 Days`, and `Last 30 Days` filters.
- **Inventory Management:** Full product CRUD, category creation, SKU search, category filtering, purchase cost & selling price tracking, stock restock/adjustment with full movement audit history (`stock_movements`).
- **Low-Stock Alerts:** Automatic detection when `stock_quantity <= min_stock_threshold`, sidebar badge count, and dedicated restock queue.
- **Billing & POS:** Interactive product picker, live cart with quantity limits, configurable GST/tax rate, customer selection, payment method tracking, printable invoices, and **atomic PostgreSQL transactions** that prevent overselling and automatically decrement stock.
- **Customer Management:** Add/edit customers, search by name/phone/email, and view per-customer purchase history.
- **Analytics & CSV Export:** Daily, weekly, and monthly revenue trends, sales by category, estimated gross profit, inventory valuation, and one-click CSV exports for sales and inventory.

## Prerequisites

- **Node.js** v18+ (tested on v24.19.0)
- **PostgreSQL** 14+ (installed locally, e.g. PostgreSQL 18)

## Local Setup & Run Instructions

### 1. Configure Environment Variables

Copy `.env.example` to `.env` in the project root (`c:\Community pj aka\.env`) and update your PostgreSQL credentials:

```env
PORT=5000
JWT_SECRET=your_long_random_secret_key
DB_HOST=localhost
DB_PORT=5432
DB_NAME=inventory_sales_db
DB_USER=postgres
DB_PASSWORD=your_postgres_password
```

### 2. Create the PostgreSQL Database

Open `psql` or pgAdmin and create the database:

```sql
CREATE DATABASE inventory_sales_db;
```

> Note: When the Express backend starts, `backend/src/config/initDb.js` automatically runs `database/schema.sql` and `database/seed.sql` to create all 8 tables, seed 5 categories, 12 demo products, 5 demo customers, 6 demo invoices, and 2 demo user accounts (only if the tables are empty).

### 3. Install Dependencies

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 4. Start the Backend & Frontend

Open two terminals:

**Terminal 1 (Backend API on port 5000):**
```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend Vite dev server on port 5173):**
```bash
cd frontend
npm run dev
```

Open **http://localhost:5173** in your browser.

### Demo Login Credentials

- **Admin (Owner):** `admin@aaravstore.example` / `admin123`
- **Staff (Cashier):** `staff@aaravstore.example` / `staff123`
