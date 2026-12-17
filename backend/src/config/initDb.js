const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const pool = require('./db');

/**
 * Ensures database tables exist and inserts initial demo data if the database
 * is empty. Safe to run multiple times because all inserts check for existing rows.
 */
async function initializeDatabase() {
    const schemaPath = path.resolve(__dirname, '../../../database/schema.sql');
    const seedPath = path.resolve(__dirname, '../../../database/seed.sql');

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    await pool.query(schemaSql);

    const seedSql = fs.readFileSync(seedPath, 'utf8');
    await pool.query(seedSql);

    // Seed default demo users if none exist yet
    const userCount = await pool.query('SELECT COUNT(*) FROM users');
    let adminId = null;

    if (Number(userCount.rows[0].count) === 0) {
        const adminHash = await bcrypt.hash('admin123', 10);
        const staffHash = await bcrypt.hash('staff123', 10);

        const adminResult = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            ['Aarav Mehta (Owner)', 'admin@aaravstore.example', adminHash, 'admin']
        );
        adminId = adminResult.rows[0].id;

        await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)`,
            ['Rohan Das (Cashier)', 'staff@aaravstore.example', staffHash, 'staff']
        );
    } else {
        const existingAdmin = await pool.query('SELECT id FROM users ORDER BY id ASC LIMIT 1');
        adminId = existingAdmin.rows[0].id;
    }

    // Seed initial stock_movements for demo products if stock_movements is empty
    const movementCount = await pool.query('SELECT COUNT(*) FROM stock_movements');
    if (Number(movementCount.rows[0].count) === 0) {
        const products = await pool.query('SELECT id, stock_quantity FROM products WHERE is_demo = TRUE');
        for (const product of products.rows) {
            await pool.query(
                `INSERT INTO stock_movements
                 (product_id, change_type, quantity_change, previous_stock, new_stock, note, created_by)
                 VALUES ($1, 'initial', $2, 0, $2, 'Initial demo inventory', $3)`,
                [product.id, product.stock_quantity, adminId]
            );
        }
    }

    // Seed realistic demo sales across the past 14 days if no sales exist
    const salesCount = await pool.query('SELECT COUNT(*) FROM sales');
    if (Number(salesCount.rows[0].count) === 0) {
        await seedDemoSales(adminId);
    }
}

async function seedDemoSales(adminId) {
    const customersRes = await pool.query('SELECT id, name FROM customers ORDER BY id ASC');
    const productsRes = await pool.query('SELECT id, sku, name, purchase_cost, selling_price FROM products ORDER BY id ASC');

    if (customersRes.rows.length === 0 || productsRes.rows.length < 4) {
        return;
    }

    const customers = customersRes.rows;
    const productsBySku = {};
    for (const p of productsRes.rows) {
        productsBySku[p.sku] = p;
    }

    const demoInvoices = [
        {
            invoiceNumber: 'INV-DEMO-1001',
            daysAgo: 12,
            customerIndex: 1,
            paymentMethod: 'UPI',
            items: [
                { sku: 'EL-101', qty: 2 },
                { sku: 'ST-301', qty: 3 },
            ],
        },
        {
            invoiceNumber: 'INV-DEMO-1002',
            daysAgo: 9,
            customerIndex: 2,
            paymentMethod: 'Card',
            items: [
                { sku: 'EL-102', qty: 1 },
                { sku: 'EL-103', qty: 1 },
            ],
        },
        {
            invoiceNumber: 'INV-DEMO-1003',
            daysAgo: 6,
            customerIndex: 3,
            paymentMethod: 'Cash',
            items: [
                { sku: 'GR-201', qty: 2 },
                { sku: 'GR-203', qty: 2 },
            ],
        },
        {
            invoiceNumber: 'INV-DEMO-1004',
            daysAgo: 4,
            customerIndex: 4,
            paymentMethod: 'UPI',
            items: [
                { sku: 'HW-501', qty: 4 },
                { sku: 'HW-502', qty: 2 },
            ],
        },
        {
            invoiceNumber: 'INV-DEMO-1005',
            daysAgo: 1,
            customerIndex: 1,
            paymentMethod: 'UPI',
            items: [
                { sku: 'PC-402', qty: 2 },
                { sku: 'GR-202', qty: 2 },
            ],
        },
        {
            invoiceNumber: 'INV-DEMO-1006',
            daysAgo: 0,
            customerIndex: 0,
            paymentMethod: 'Cash',
            items: [
                { sku: 'EL-101', qty: 1 },
                { sku: 'ST-302', qty: 2 },
                { sku: 'HW-501', qty: 2 },
            ],
        },
    ];

    const taxRate = 18.0;

    for (const inv of demoInvoices) {
        const customer = customers[inv.customerIndex % customers.length];
        let subtotal = 0;

        const resolvedItems = inv.items
            .map((item) => {
                const product = productsBySku[item.sku];
                if (!product) return null;
                const unitPrice = Number(product.selling_price);
                const lineTotal = unitPrice * item.qty;
                subtotal += lineTotal;
                return {
                    productId: product.id,
                    productName: product.name,
                    quantity: item.qty,
                    unitPrice,
                    purchaseCost: Number(product.purchase_cost),
                    lineTotal,
                };
            })
            .filter(Boolean);

        if (resolvedItems.length === 0) continue;

        const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
        const totalAmount = Number((subtotal + taxAmount).toFixed(2));

        const saleRes = await pool.query(
            `INSERT INTO sales
             (invoice_number, customer_id, user_id, subtotal, tax_rate, tax_amount, total_amount, payment_method, is_demo, created_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, TRUE, NOW() - ($9 || ' days')::INTERVAL)
             RETURNING id`,
            [
                inv.invoiceNumber,
                customer.id,
                adminId,
                subtotal,
                taxRate,
                taxAmount,
                totalAmount,
                inv.paymentMethod,
                String(inv.daysAgo),
            ]
        );

        const saleId = saleRes.rows[0].id;

        for (const item of resolvedItems) {
            await pool.query(
                `INSERT INTO sale_items
                 (sale_id, product_id, product_name, quantity, unit_price, purchase_cost, line_total)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [
                    saleId,
                    item.productId,
                    item.productName,
                    item.quantity,
                    item.unitPrice,
                    item.purchaseCost,
                    item.lineTotal,
                ]
            );
        }
    }
}

module.exports = { initializeDatabase };
