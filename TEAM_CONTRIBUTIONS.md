# Team Contributions (4-Member Module Division)

This project is structured into four clear, independent modules so each team member owns specific files, database entities, and features.

---

## Member 1: Frontend & Dashboard Developer
**Focus:** Visual design system, application shell, navigation, responsiveness, and the main business dashboard.

### Primary Files Owned
- `frontend/src/styles/tokens.css`
- `frontend/src/components/Layout.jsx`
- `frontend/src/components/Sidebar.jsx`
- `frontend/src/components/Header.jsx`
- `frontend/src/components/StatCard.jsx`
- `frontend/src/components/StatusBadge.jsx`
- `frontend/src/components/EmptyState.jsx`
- `frontend/src/modules/dashboard/DashboardPage.jsx`

### Features Implemented
- Warm-neutral "Operate" design system with tabular numeric alignment (`tabular-nums`).
- Responsive sidebar that collapses into a slide-over drawer on mobile (`<= 768px`).
- Business Dashboard with `Today`, `Last 7 Days`, and `Last 30 Days` filters.
- Recharts `AreaChart` for daily sales revenue trends, top-selling products table, recent transactions, and low-stock preview.

### APIs Consumed
- `GET /api/dashboard/summary?range=today|7d|30d`

### Demo Sequence
1. Show the desktop and mobile (`375px`) layouts and sidebar drawer.
2. Switch between `Today`, `Last 7 Days`, and `Last 30 Days` on the Dashboard and explain how KPIs and the chart update from PostgreSQL.

---

## Member 2: Inventory Management Developer
**Focus:** Product CRUD, categories, stock adjustments, stock movement audit trail, and low-stock alerts.

### Primary Files Owned
- `backend/src/routes/productRoutes.js`
- `backend/src/routes/categoryRoutes.js`
- `frontend/src/modules/inventory/InventoryPage.jsx`
- `frontend/src/modules/inventory/LowStockPage.jsx`
- `frontend/src/modules/inventory/ProductModal.jsx`
- `frontend/src/modules/inventory/StockAdjustModal.jsx`

### Features Implemented
- Add, edit, and delete products (with safeguard preventing deletion if a product is used in existing sales).
- Search by product name or SKU, and filter by category.
- Create new product categories.
- Restock or manually adjust stock quantities inside a PostgreSQL transaction, logging every change to `stock_movements`.
- Dedicated Low-Stock Alerts page showing items where `stock_quantity <= min_stock_threshold` and their shortfall.

### APIs Owned & Consumed
- `GET/POST/PUT/DELETE /api/products`, `PATCH /api/products/:id/stock`, `GET /api/products/:id/movements`, `GET /api/products/low-stock`
- `GET/POST/DELETE /api/categories`

### Demo Sequence
1. Add a new product and show its initial entry in `Stock` movement history.
2. Adjust stock below its threshold and show it appear in `Low Stock Alerts` and the sidebar badge.

---

## Member 3: Billing & Sales Developer
**Focus:** POS billing screen, cart calculations, GST calculation, printable invoices, sales history, and customer management.

### Primary Files Owned
- `backend/src/routes/saleRoutes.js`
- `backend/src/routes/customerRoutes.js`
- `frontend/src/modules/billing/BillingPage.jsx`
- `frontend/src/modules/billing/SalesHistoryPage.jsx`
- `frontend/src/modules/billing/InvoiceModal.jsx`
- `frontend/src/modules/billing/CustomersPage.jsx`

### Features Implemented
- Interactive POS product picker with live stock badges and oversell prevention.
- Cart management (add, increment, decrement, remove) with live subtotal, configurable GST %, and grand total calculation.
- Printable invoice modal (`window.print()` with `@media print` styling).
- Sales history search and customer CRUD with per-customer purchase history.

### APIs Owned & Consumed
- `GET/POST /api/sales`, `GET /api/sales/:id`
- `GET/POST/PUT /api/customers`, `GET /api/customers/:id/sales`

### Demo Sequence
1. Create a bill with 2 items, select a customer, and complete the sale.
2. Print/preview the generated invoice, then show in Inventory that stock decreased automatically.

---

## Member 4: Backend, Database & Analytics Developer
**Focus:** PostgreSQL schema, Express server, JWT authentication, analytics aggregation queries, CSV export, and store settings.

### Primary Files Owned
- `database/schema.sql`
- `database/seed.sql`
- `backend/src/server.js`
- `backend/src/config/db.js`
- `backend/src/config/initDb.js`
- `backend/src/middleware/auth.js`
- `backend/src/utils/csvExport.js`
- `backend/src/routes/authRoutes.js`
- `backend/src/routes/dashboardRoutes.js`
- `backend/src/routes/analyticsRoutes.js`
- `backend/src/routes/settingsRoutes.js`
- `frontend/src/context/AuthContext.jsx`
- `frontend/src/services/api.js`
- `frontend/src/modules/auth/LoginPage.jsx`
- `frontend/src/modules/analytics/AnalyticsPage.jsx`
- `frontend/src/modules/analytics/SettingsPage.jsx`

### Features Implemented
- 8-table PostgreSQL relational schema with foreign keys, check constraints, and indexes.
- Automatic schema & realistic demo data seeding (`is_demo = TRUE` flag).
- Password hashing (`bcryptjs`) and JWT route protection (`authenticateToken`, `requireAdmin`).
- Daily/Weekly/Monthly revenue aggregation, category breakdown, gross profit estimation, inventory valuation, and CSV export.

### Demo Sequence
1. Explain the 8 PostgreSQL tables and how `POST /api/sales` uses `BEGIN`/`COMMIT`/`ROLLBACK` transactions.
2. Open `Reports & Export`, switch between Daily/Weekly/Monthly, and export a CSV file.
