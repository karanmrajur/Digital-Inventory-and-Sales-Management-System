# Viva Preparation Guide

## 1. Simple Overview of the Project
**VyaparLedger** is a full-stack web application built for small retail businesses to replace paper registers. It lets shop owners track products and stock levels, receive low-stock alerts, generate GST-compliant bills at the counter, manage repeat customers, and view real-time revenue and profit reports backed by a PostgreSQL database.

---

## 2. Individual Member Explanations & Likely Viva Questions

### Member 1 (Frontend & Dashboard)
**Your 30-second pitch:**
"I built the main React layout, responsive navigation drawer, reusable UI components (`StatCard`, `StatusBadge`, `EmptyState`), and the Business Dashboard. All numbers on the dashboard come from PostgreSQL via `/api/dashboard/summary` and update dynamically when you switch between Today, Last 7 Days, and Last 30 Days."

**Common Questions:**
- *Q: How did you make the dashboard responsive on mobile?*
  **A:** Using CSS media queries in `tokens.css`. Below `1024px` the 4-column KPI grid switches to 2 columns, and below `768px` the fixed sidebar slides off-screen and opens as a drawer via the menu button in `Header.jsx`.
- *Q: How are the charts rendered?*
  **A:** Using `Recharts` (`ResponsiveContainer` + `AreaChart`), which automatically resizes to fit its parent container on desktop and mobile.

---

### Member 2 (Inventory Management)
**Your 30-second pitch:**
"I built the Inventory module: adding, editing, and deleting products, organizing them into categories, adjusting stock quantities, and detecting low-stock items. Every stock change is recorded in the `stock_movements` table so the owner has a complete audit trail."

**Common Questions:**
- *Q: What happens if someone tries to delete a product that was already sold on an invoice?*
  **A:** In `productRoutes.js`, `DELETE /api/products/:id` checks `sale_items` first and returns a `409 Conflict` error so historical invoices are never broken.
- *Q: How are low-stock alerts detected?*
  **A:** Each product has a `min_stock_threshold`. The query `WHERE stock_quantity <= min_stock_threshold` in `/api/products/low-stock` dynamically finds every item needing restock.

---

### Member 3 (Billing & Sales)
**Your 30-second pitch:**
"I built the POS Billing screen, cart calculations, printable invoices, Sales History, and Customer Management. When a cashier completes a bill, the backend validates stock, calculates subtotal and GST, creates the invoice, and reduces product stock."

**Common Questions:**
- *Q: How do you prevent selling more units than are in stock?*
  **A:** Both the frontend (`BillingPage.jsx` checks `maxStock`) and the backend (`saleRoutes.js` locks the product row with `SELECT ... FOR UPDATE` and checks `stock_quantity < quantity`) enforce this rule.
- *Q: How does invoice printing work?*
  **A:** `InvoiceModal.jsx` triggers `window.print()`, and `@media print` rules in `tokens.css` hide the sidebar, header, and buttons so only the clean invoice prints.

---

### Member 4 (Backend, Database & Analytics)
**Your 30-second pitch:**
"I designed the 8-table PostgreSQL schema, built the Express REST API server, implemented JWT authentication with `bcryptjs`, and wrote the SQL aggregation queries for Analytics and CSV export."

**Common Questions:**
- *Q: Why do you use database transactions (`BEGIN` / `COMMIT` / `ROLLBACK`) during billing?*
  **A:** Creating a sale updates multiple tables (`sales`, `sale_items`, `products`, and `stock_movements`). If any step fails—for example, one item is out of stock—`ROLLBACK` cancels the entire operation so we never end up with a saved invoice without reduced stock.
- *Q: How are passwords stored securely?*
  **A:** We never store plain-text passwords. `bcryptjs` hashes passwords with a salt before storing `password_hash` in the `users` table, and `jwt.sign` issues a signed Bearer token on login.
- *Q: How is gross profit estimated?*
  **A:** Each `sale_items` row snapshots both `unit_price` and `purchase_cost` at the time of sale, so `SUM((unit_price - purchase_cost) * quantity)` gives an accurate profit estimate even if product prices change later.
