const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/customers - Search and list customers with order counts and total spend
router.get('/', async (req, res) => {
    try {
        const { search = '' } = req.query;
        const params = [];
        let whereClause = '';

        if (search.trim()) {
            params.push(`%${search.trim()}%`);
            whereClause = 'WHERE c.name ILIKE $1 OR c.phone ILIKE $1 OR c.email ILIKE $1';
        }

        const result = await pool.query(
            `SELECT c.id, c.name, c.phone, c.email, c.address, c.is_demo, c.created_at,
                    COUNT(s.id)::int AS total_orders,
                    COALESCE(SUM(s.total_amount), 0)::numeric(12, 2) AS total_spent
             FROM customers c
             LEFT JOIN sales s ON s.customer_id = c.id
             ${whereClause}
             GROUP BY c.id
             ORDER BY c.name ASC`,
            params
        );

        return res.json(result.rows);
    } catch (error) {
        console.error('Get customers error:', error);
        return res.status(500).json({ error: 'Failed to load customers.' });
    }
});

// GET /api/customers/:id/sales - View invoice history for a specific customer
router.get('/:id/sales', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query(
            `SELECT s.id, s.invoice_number, s.subtotal, s.tax_rate, s.tax_amount,
                    s.total_amount, s.payment_method, s.is_demo, s.created_at
             FROM sales s
             WHERE s.customer_id = $1
             ORDER BY s.created_at DESC`,
            [id]
        );
        return res.json(result.rows);
    } catch (error) {
        console.error('Get customer sales error:', error);
        return res.status(500).json({ error: 'Failed to load customer purchase history.' });
    }
});

// POST /api/customers - Add a new customer
router.post('/', async (req, res) => {
    try {
        const { name, phone = '', email = '', address = '' } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ error: 'Customer name is required.' });
        }

        const result = await pool.query(
            `INSERT INTO customers (name, phone, email, address, is_demo)
             VALUES ($1, $2, $3, $4, FALSE)
             RETURNING *`,
            [name.trim(), phone.trim(), email.trim(), address.trim()]
        );
        return res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error('Create customer error:', error);
        return res.status(500).json({ error: 'Failed to create customer.' });
    }
});

// PUT /api/customers/:id - Update customer information
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { name, phone = '', email = '', address = '' } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({ error: 'Customer name is required.' });
        }

        const result = await pool.query(
            `UPDATE customers
             SET name = $1, phone = $2, email = $3, address = $4
             WHERE id = $5
             RETURNING *`,
            [name.trim(), phone.trim(), email.trim(), address.trim(), id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Customer not found.' });
        }
        return res.json(result.rows[0]);
    } catch (error) {
        console.error('Update customer error:', error);
        return res.status(500).json({ error: 'Failed to update customer.' });
    }
});

module.exports = router;
