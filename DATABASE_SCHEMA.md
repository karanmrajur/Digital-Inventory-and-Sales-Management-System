# Database Schema Documentation

The PostgreSQL database (`inventory_sales_db`) consists of 8 relational tables defined in [database/schema.sql](file:///c:/Community%20pj%20aka/database/schema.sql).

## Entity Relationships

- `categories (1) ────< (N) products`: Each product optionally belongs to a category (`ON DELETE SET NULL`).
- `products (1) ────< (N) stock_movements`: Every initial stock, restock, sale, or manual adjustment is logged (`ON DELETE CASCADE`).
- `customers (1) ────< (N) sales`: Invoices can be linked to a saved customer or left `NULL` for walk-in counter sales (`ON DELETE SET NULL`).
- `users (1) ────< (N) sales`: Tracks which staff/admin user generated each invoice.
- `sales (1) ────< (N) sale_items`: Each invoice contains one or more line items (`ON DELETE CASCADE`).
- `products (1) ────< (N) sale_items`: Prevents deleting a product that appears on a historical invoice (`ON DELETE RESTRICT`).

## Tables Overview

1. **`users`**: `id`, `name`, `email` (unique), `password_hash`, `role` (`admin` | `staff`), `created_at`.
2. **`business_settings`**: Single-row (`id = 1`) store profile, currency symbol (`₹`), default GST rate (`18.00`), and default low-stock threshold.
3. **`categories`**: `id`, `name` (unique), `description`, `created_at`.
4. **`products`**: `id`, `sku` (unique), `name`, `category_id`, `purchase_cost`, `selling_price`, `stock_quantity`, `min_stock_threshold`, `unit`, `is_demo`, `created_at`, `updated_at`.
5. **`stock_movements`**: `id`, `product_id`, `change_type` (`initial` | `restock` | `sale` | `adjustment`), `quantity_change`, `previous_stock`, `new_stock`, `note`, `created_by`, `created_at`.
6. **`customers`**: `id`, `name`, `phone`, `email`, `address`, `is_demo`, `created_at`.
7. **`sales`**: `id`, `invoice_number` (unique), `customer_id`, `user_id`, `subtotal`, `tax_rate`, `tax_amount`, `total_amount`, `payment_method`, `is_demo`, `created_at`.
8. **`sale_items`**: `id`, `sale_id`, `product_id`, `product_name`, `quantity`, `unit_price`, `purchase_cost`, `line_total`.
