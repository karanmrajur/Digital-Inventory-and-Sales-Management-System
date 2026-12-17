const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/sales - List sales invoices with optional search and date filter
router.get('/', async (req, res) => {
    try {
        const { search = '' } = req.query;
        const params = [];
        let whereClause = '';

        if (search.trim()) {
            params.push(`%${search.trim()}%`);
            whereClause = `WHERE s.invoice_number ILIKE $1 OR COALESCE(c.name, 'Walk-in Customer') ILIKE $1`;
        }

        const result = await pool.query(
            `SELECT s.id, s.invoice_number, s.customer_id,
                    COALESCE(c.name, 'Walk-in Customer') AS customer_name,
                    s.subtotal, s.tax_rate, s.tax_amount, s.total_amount,
                    s.payment_method, s.is_demo, s.created_at,
                    u.name AS cashier_name,
                    COUNT(si.id)::int AS item_count
             FROM sales s
             LEFT JOIN customers c ON c.id = s.customer_id
             LEFT JOIN users u ON u.id = s.user_id
             LEFT JOIN sale_items si ON si.sale_id = s.id
             ${whereClause}
             GROUP BY s.id, c.name, u.name
             ORDER BY s.created_at DESC, s.id DESC`,
            params
        );

        return res.json(result.rows);
    } catch (error) {
        console.error('Get sales error:', error);
        return res.status(500).json({ error: 'Failed to load sales history.' });
    }
});

// GET /api/sales/:id - Get full invoice details including line items and business info
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const saleRes = await pool.query(
            `SELECT s.*, COALESCE(c.name, 'Walk-in Customer') AS customer_name,
                    c.phone AS customer_phone, c.email AS customer_email, c.address AS customer_address,
                    u.name AS cashier_name
             FROM sales s
             LEFT JOIN customers c ON c.id = s.customer_id
             LEFT JOIN users u ON u.id = s.user_id
             WHERE s.id = $1`,
            [id]
        );

        if (saleRes.rows.length === 0) {
            return res.status(404).json({ error: 'Invoice not found.' });
        }

        const itemsRes = await pool.query(
            `SELECT si.*, p.sku, p.unit
             FROM sale_items si
             LEFT JOIN products p ON p.id = si.product_id
             WHERE si.sale_id = $1
             ORDER BY si.id ASC`,
            [id]
        );

        return res.json({
            ...saleRes.rows[0],
            items: itemsRes.rows,
        });
    } catch (error) {
        console.error('Get sale detail error:', error);
        return res.status(500).json({ error: 'Failed to load invoice details.' });
    }
});

// POST /api/sales - Create a new sale/invoice inside a PostgreSQL transaction.
// Validates stock availability, records sale items, decrements stock, and logs movements.
router.post('/', async (req, res) => {
    const client = await pool.connect();
    try {
        const { customerId, items, taxRate, paymentMethod = 'Cash' } = req.body;

        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ error: 'Add at least one product to the bill.' });
        }

        const validMethods = ['Cash', 'UPI', 'Card', 'Bank Transfer'];
        if (!validMethods.includes(paymentMethod)) {
            return res.status(400).json({ error: 'Invalid payment method.' });
        }

        await client.query('BEGIN');

        // Use configured default tax rate if caller didn't explicitly override it
        let appliedTaxRate = Number(taxRate);
        if (taxRate === undefined || taxRate === null || Number.isNaN(appliedTaxRate)) {
            const settingsRes = await client.query('SELECT default_tax_rate FROM business_settings WHERE id = 1');
            appliedTaxRate = settingsRes.rows.length > 0 ? Number(settingsRes.rows[0].default_tax_rate) : 18;
        }

        if (appliedTaxRate < 0 || appliedTaxRate > 100) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Tax rate must be between 0% and 100%.' });
        }

        let subtotal = 0;
        const verifiedItems = [];

        // Lock each product row and verify sufficient stock before inserting anything
        for (const rawItem of items) {
            const productId = Number(rawItem.productId);
            const quantity = Number(rawItem.quantity);

            if (!Number.isInteger(productId) || !Number.isInteger(quantity) || quantity <= 0) {
                await client.query('ROLLBACK');
                return res.status(400).json({ error: 'Each item must have a valid product and positive integer quantity.' });
            }

            const productRes = await client.query(
                'SELECT id, name, purchase_cost, selling_price, stock_quantity FROM products WHERE id = $1 FOR UPDATE',
                [productId]
            );

            if (productRes.rows.length === 0) {
                await client.query('ROLLBACK');
                return res.status(404).json({ error: `Product #${productId} was not found.` });
            }

            const product = productRes.rows[0];
            if (product.stock_quantity < quantity) {
                await client.query('ROLLBACK');
                return res.status(400).json({
                    error: `Insufficient stock for "${product.name}". Available: ${product.stock_quantity}, requested: ${quantity}.`,
                });
            }

            const unitPrice = Number(product.selling_price);
            const lineTotal = Number((unitPrice * quantity).toFixed(2));
            subtotal += lineTotal;

            verifiedItems.push({
                productId: product.id,
                productName: product.name,
                quantity,
                unitPrice,
                purchaseCost: Number(product.purchase_cost),
                lineTotal,
                previousStock: product.stock_quantity,
                newStock: product.stock_quantity - quantity,
            });
        }

        subtotal = Number(subtotal.toFixed(2));
        const taxAmount = Number(((subtotal * appliedTaxRate) / 100).toFixed(2));
        const totalAmount = Number((subtotal + taxAmount).toFixed(2));

        // Generate a readable, unique invoice number like INV-20261127-4821
        const now = new Date();
        const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
        const randomPart = Math.floor(1000 + Math.random() * 9000);
        const invoiceNumber = `INV-${datePart}-${randomPart}`;

        const saleRes = await client.query(
            `INSERT INTO sales
             (invoice_number, customer_id, user_id, subtotal, tax_rate, tax_amount, total_amount, payment_method, is_demo)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE)
             RETURNING *`,
            [
                invoiceNumber,
                customerId || null,
                req.user.id,
                subtotal,
                appliedTaxRate,
                taxAmount,
                totalAmount,
                paymentMethod,
            ]
        );

        const sale = saleRes.rows[0];

        // Insert line items, reduce product stock, and log stock movement
        for (const item of verifiedItems) {
            await client.query(
                `INSERT INTO sale_items
                 (sale_id, product_id, product_name, quantity, unit_price, purchase_cost, line_total)
                 VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [
                    sale.id,
                    item.productId,
                    item.productName,
                    item.quantity,
                    item.unitPrice,
                    item.purchaseCost,
                    item.lineTotal,
                ]
            );

            await client.query(
                'UPDATE products SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
                [item.newStock, item.productId]
            );

            await client.query(
                `INSERT INTO stock_movements
                 (product_id, change_type, quantity_change, previous_stock, new_stock, note, created_by)
                 VALUES ($1, 'sale', $2, $3, $4, $5, $6)`,
                [
                    item.productId,
                    -item.quantity,
                    item.previousStock,
                    item.newStock,
                    `Sold via ${invoiceNumber}`,
                    req.user.id,
                ]
            );
        }

        await client.query('COMMIT');

        return res.status(201).json({
            ...sale,
            items: verifiedItems,
        });
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Create sale error:', error);
        return res.status(500).json({ error: 'Failed to complete sale.' });
    } finally {
        client.release();
    }
});

module.exports = router;
