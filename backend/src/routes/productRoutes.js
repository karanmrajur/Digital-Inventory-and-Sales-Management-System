const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/products - List products with optional search, category, and low-stock filters
router.get('/', async (req, res) => {
    try {
        const { search = '', categoryId = '', lowStock = '' } = req.query;
        const conditions = [];
        const params = [];

        if (search.trim()) {
            params.push(`%${search.trim()}%`);
            conditions.push(`(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length})`);
        }

        if (categoryId) {
            params.push(Number(categoryId));
            conditions.push(`p.category_id = $${params.length}`);
        }

        if (lowStock === 'true') {
            conditions.push('p.stock_quantity <= p.min_stock_threshold');
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

        const result = await pool.query(
            `SELECT p.id, p.sku, p.name, p.category_id, c.name AS category_name,
                    p.purchase_cost, p.selling_price, p.stock_quantity,
                    p.min_stock_threshold, p.unit, p.is_demo, p.created_at, p.updated_at,
                    (p.stock_quantity <= p.min_stock_threshold) AS is_low_stock
             FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             ${whereClause}
             ORDER BY p.name ASC`,
            params
        );

        return res.json(result.rows);
    } catch (error) {
        console.error('Get products error:', error);
        return res.status(500).json({ error: 'Failed to load products.' });
    }
});

// GET /api/products/low-stock - Return products at or below their minimum stock threshold
router.get('/low-stock', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT p.id, p.sku, p.name, p.category_id, c.name AS category_name,
                    p.purchase_cost, p.selling_price, p.stock_quantity,
                    p.min_stock_threshold, p.unit,
                    (p.min_stock_threshold - p.stock_quantity) AS deficit
             FROM products p
             LEFT JOIN categories c ON c.id = p.category_id
             WHERE p.stock_quantity <= p.min_stock_threshold
             ORDER BY p.stock_quantity ASC, p.name ASC`
        );
        return res.json(result.rows);
    } catch (error) {
        console.error('Get low-stock products error:', error);
        return res.status(500).json({ error: 'Failed to load low-stock alerts.' });
    }
});

// GET /api/products/:id/movements - View stock movement history for a specific product
router.get('/:id/movements', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `SELECT sm.id, sm.change_type, sm.quantity_change, sm.previous_stock,
                    sm.new_stock, sm.note, sm.created_at, u.name AS actor_name
             FROM stock_movements sm
             LEFT JOIN users u ON u.id = sm.created_by
             WHERE sm.product_id = $1
             ORDER BY sm.created_at DESC, sm.id DESC
             LIMIT 50`,
            [id]
        );
        return res.json(result.rows);
    } catch (error) {
        console.error('Get stock movements error:', error);
        return res.status(500).json({ error: 'Failed to load stock movement history.' });
    }
});

// POST /api/products - Create a new product and log its initial stock movement
router.post('/', async (req, res) => {
    const client = await pool.connect();
    try {
        const {
            sku,
            name,
            category_id,
            purchase_cost,
            selling_price,
            stock_quantity,
            min_stock_threshold,
            unit,
        } = req.body;

        if (!sku || !name) {
            return res.status(400).json({ error: 'SKU and product name are required.' });
        }

        const cost = Number(purchase_cost);
        const price = Number(selling_price);
        const stock = Number(stock_quantity ?? 0);
        const threshold = Number(min_stock_threshold ?? 10);

        if (Number.isNaN(cost) || cost < 0 || Number.isNaN(price) || price < 0) {
            return res.status(400).json({ error: 'Purchase cost and selling price must be valid non-negative numbers.' });
        }
        if (!Number.isInteger(stock) || stock < 0 || !Number.isInteger(threshold) || threshold < 0) {
            return res.status(400).json({ error: 'Stock quantity and threshold must be non-negative integers.' });
        }

        await client.query('BEGIN');

        const insertRes = await client.query(
            `INSERT INTO products
             (sku, name, category_id, purchase_cost, selling_price, stock_quantity, min_stock_threshold, unit, is_demo)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, FALSE)
             RETURNING *`,
            [
                sku.trim().toUpperCase(),
                name.trim(),
                category_id || null,
                cost,
                price,
                stock,
                threshold,
                (unit || 'pcs').trim(),
            ]
        );

        const product = insertRes.rows[0];

        // Log initial stock entry for traceability
        await client.query(
            `INSERT INTO stock_movements
             (product_id, change_type, quantity_change, previous_stock, new_stock, note, created_by)
             VALUES ($1, 'initial', $2, 0, $2, 'Initial product creation', $3)`,
            [product.id, stock, req.user.id]
        );

        await client.query('COMMIT');
        return res.status(201).json(product);
    } catch (error) {
        await client.query('ROLLBACK');
        if (error.code === '23505') {
            return res.status(409).json({ error: 'A product with this SKU already exists.' });
        }
        console.error('Create product error:', error);
        return res.status(500).json({ error: 'Failed to create product.' });
    } finally {
        client.release();
    }
});

// PUT /api/products/:id - Update product metadata and pricing
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const {
            sku,
            name,
            category_id,
            purchase_cost,
            selling_price,
            min_stock_threshold,
            unit,
        } = req.body;

        if (!sku || !name) {
            return res.status(400).json({ error: 'SKU and product name are required.' });
        }

        const cost = Number(purchase_cost);
        const price = Number(selling_price);
        const threshold = Number(min_stock_threshold ?? 10);

        if (Number.isNaN(cost) || cost < 0 || Number.isNaN(price) || price < 0) {
            return res.status(400).json({ error: 'Costs and prices must be non-negative numbers.' });
        }
        if (!Number.isInteger(threshold) || threshold < 0) {
            return res.status(400).json({ error: 'Minimum stock threshold must be a non-negative integer.' });
        }

        const result = await pool.query(
            `UPDATE products
             SET sku = $1,
                 name = $2,
                 category_id = $3,
                 purchase_cost = $4,
                 selling_price = $5,
                 min_stock_threshold = $6,
                 unit = $7,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $8
             RETURNING *`,
            [
                sku.trim().toUpperCase(),
                name.trim(),
                category_id || null,
                cost,
                price,
                threshold,
                (unit || 'pcs').trim(),
                id,
            ]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found.' });
        }

        return res.json(result.rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'Another product already uses this SKU.' });
        }
        console.error('Update product error:', error);
        return res.status(500).json({ error: 'Failed to update product.' });
    }
});

// PATCH /api/products/:id/stock - Restock or manually adjust stock quantity with audit log
router.patch('/:id/stock', async (req, res) => {
    const client = await pool.connect();
    try {
        const { id } = req.params;
        const { quantityChange, changeType = 'restock', note = '' } = req.body;

        const delta = Number(quantityChange);
        if (!Number.isInteger(delta) || delta === 0) {
            return res.status(400).json({ error: 'Quantity change must be a non-zero integer.' });
        }

        if (!['restock', 'adjustment'].includes(changeType)) {
            return res.status(400).json({ error: 'Change type must be restock or adjustment.' });
        }

        await client.query('BEGIN');

        // Lock row for safe concurrent stock updates
        const currentRes = await client.query(
            'SELECT id, stock_quantity FROM products WHERE id = $1 FOR UPDATE',
            [id]
        );
        if (currentRes.rows.length === 0) {
            await client.query('ROLLBACK');
            return res.status(404).json({ error: 'Product not found.' });
        }

        const previousStock = currentRes.rows[0].stock_quantity;
        const newStock = previousStock + delta;

        if (newStock < 0) {
            await client.query('ROLLBACK');
            return res.status(400).json({
                error: `Cannot reduce stock below 0 (current stock: ${previousStock}).`,
            });
        }

        const updateRes = await client.query(
            `UPDATE products
             SET stock_quantity = $1, updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
             RETURNING *`,
            [newStock, id]
        );

        await client.query(
            `INSERT INTO stock_movements
             (product_id, change_type, quantity_change, previous_stock, new_stock, note, created_by)
             VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [id, changeType, delta, previousStock, newStock, note.trim(), req.user.id]
        );

        await client.query('COMMIT');
        return res.json(updateRes.rows[0]);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('Adjust stock error:', error);
        return res.status(500).json({ error: 'Failed to update stock.' });
    } finally {
        client.release();
    }
});

// DELETE /api/products/:id - Delete a product (safeguarded if it appears on past invoices)
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const usedInSales = await pool.query(
            'SELECT COUNT(*) FROM sale_items WHERE product_id = $1',
            [id]
        );
        if (Number(usedInSales.rows[0].count) > 0) {
            return res.status(409).json({
                error: 'Cannot delete this product because it is referenced in existing sales invoices.',
            });
        }

        const result = await pool.query('DELETE FROM products WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found.' });
        }

        return res.json({ message: 'Product deleted successfully.' });
    } catch (error) {
        console.error('Delete product error:', error);
        return res.status(500).json({ error: 'Failed to delete product.' });
    }
});

module.exports = router;
