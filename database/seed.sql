-- ============================================================================
-- Digital Inventory & Sales Management System - Realistic Demo Seed Data
-- Note: Demo records are marked with is_demo = TRUE so they can be clearly
-- distinguished from real user-entered records.
-- ============================================================================

-- 1. Default Business Settings
INSERT INTO business_settings (
    id, business_name, business_phone, business_email, business_address,
    currency_symbol, default_tax_rate, default_low_stock_threshold
) VALUES (
    1,
    'Aarav General & Electronics',
    '+91 98765 43210',
    'billing@aaravstore.example',
    '14 MG Road, Indiranagar, Bengaluru',
    '₹',
    18.00,
    10
) ON CONFLICT (id) DO NOTHING;

-- 2. Categories
INSERT INTO categories (name, description) VALUES
    ('Electronics & Accessories', 'Chargers, cables, earphones, and small gadgets'),
    ('Groceries & Staples', 'Daily essentials, packaged foods, and beverages'),
    ('Stationery & Office', 'Notebooks, pens, folders, and desk supplies'),
    ('Personal Care', 'Soaps, sanitizers, and hygiene products'),
    ('Home & Hardware', 'Bulbs, batteries, tapes, and utility tools')
ON CONFLICT (name) DO NOTHING;

-- 3. Demo Products (12 realistic Indian retail items, including 3 low-stock items)
INSERT INTO products (
    sku, name, category_id, purchase_cost, selling_price,
    stock_quantity, min_stock_threshold, unit, is_demo
) VALUES
    ('EL-101', 'USB-C Fast Charging Cable (1m)', (SELECT id FROM categories WHERE name = 'Electronics & Accessories'), 120.00, 249.00, 42, 10, 'pcs', TRUE),
    ('EL-102', '20W Type-C Wall Adapter', (SELECT id FROM categories WHERE name = 'Electronics & Accessories'), 380.00, 699.00, 6, 10, 'pcs', TRUE),
    ('EL-103', 'Wired In-Ear Earphones', (SELECT id FROM categories WHERE name = 'Electronics & Accessories'), 180.00, 349.00, 28, 8, 'pcs', TRUE),
    ('GR-201', 'Premium Basmati Rice (5kg)', (SELECT id FROM categories WHERE name = 'Groceries & Staples'), 420.00, 560.00, 18, 8, 'bag', TRUE),
    ('GR-202', 'Cold-Pressed Mustard Oil (1L)', (SELECT id FROM categories WHERE name = 'Groceries & Staples'), 145.00, 195.00, 4, 12, 'bottle', TRUE),
    ('GR-203', 'Assam Loose Leaf Tea (500g)', (SELECT id FROM categories WHERE name = 'Groceries & Staples'), 160.00, 240.00, 25, 10, 'pack', TRUE),
    ('ST-301', 'A4 Ruled Spiral Notebook (200p)', (SELECT id FROM categories WHERE name = 'Stationery & Office'), 55.00, 95.00, 60, 15, 'pcs', TRUE),
    ('ST-302', 'Gel Pen Pack (Blue, 10 pcs)', (SELECT id FROM categories WHERE name = 'Stationery & Office'), 65.00, 110.00, 35, 10, 'pack', TRUE),
    ('PC-401', 'Hand Sanitizer Gel (500ml)', (SELECT id FROM categories WHERE name = 'Personal Care'), 95.00, 165.00, 5, 10, 'bottle', TRUE),
    ('PC-402', 'Herbal Bath Soap (Pack of 4)', (SELECT id FROM categories WHERE name = 'Personal Care'), 110.00, 175.00, 32, 10, 'pack', TRUE),
    ('HW-501', '9W LED Cool Daylight Bulb', (SELECT id FROM categories WHERE name = 'Home & Hardware'), 60.00, 120.00, 48, 12, 'pcs', TRUE),
    ('HW-502', 'AA Alkaline Batteries (Pack of 4)', (SELECT id FROM categories WHERE name = 'Home & Hardware'), 70.00, 130.00, 22, 10, 'pack', TRUE)
ON CONFLICT (sku) DO NOTHING;

-- 4. Demo Customers
INSERT INTO customers (name, phone, email, address, is_demo)
SELECT * FROM (VALUES
    ('Walk-in Customer', '', '', 'Store Counter', TRUE),
    ('Priya Sharma', '+91 98450 11223', 'priya.sharma@example.com', 'Koramangala 4th Block, Bengaluru', TRUE),
    ('Rahul Verma', '+91 99001 44556', 'rahul.verma@example.com', 'Indiranagar 100ft Road, Bengaluru', TRUE),
    ('Meera Nair', '+91 97312 77889', 'meera.nair@example.com', 'HSR Layout Sector 2, Bengaluru', TRUE),
    ('Vikram Patel', '+91 98860 33445', 'vikram.patel@example.com', 'Jayanagar 3rd Block, Bengaluru', TRUE)
) AS v(name, phone, email, address, is_demo)
WHERE NOT EXISTS (SELECT 1 FROM customers WHERE is_demo = TRUE);
