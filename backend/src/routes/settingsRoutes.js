const express = require('express');
const pool = require('../config/db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/settings - Load store configuration (currency, GST rate, business info)
router.get('/', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM business_settings WHERE id = 1');
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Business settings not initialized.' });
        }
        return res.json(result.rows[0]);
    } catch (error) {
        console.error('Get settings error:', error);
        return res.status(500).json({ error: 'Failed to load business settings.' });
    }
});

// PUT /api/settings - Update store configuration (admin only)
router.put('/', requireAdmin, async (req, res) => {
    try {
        const {
            business_name,
            business_phone,
            business_email,
            business_address,
            currency_symbol,
            default_tax_rate,
            default_low_stock_threshold,
        } = req.body;

        if (!business_name || !business_name.trim()) {
            return res.status(400).json({ error: 'Business name is required.' });
        }

        const tax = Number(default_tax_rate);
        const threshold = Number(default_low_stock_threshold);

        if (Number.isNaN(tax) || tax < 0 || tax > 100) {
            return res.status(400).json({ error: 'Default tax rate must be between 0 and 100.' });
        }
        if (!Number.isInteger(threshold) || threshold < 0) {
            return res.status(400).json({ error: 'Low stock threshold must be a non-negative integer.' });
        }

        const result = await pool.query(
            `UPDATE business_settings
             SET business_name = $1,
                 business_phone = $2,
                 business_email = $3,
                 business_address = $4,
                 currency_symbol = $5,
                 default_tax_rate = $6,
                 default_low_stock_threshold = $7,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = 1
             RETURNING *`,
            [
                business_name.trim(),
                (business_phone || '').trim(),
                (business_email || '').trim(),
                (business_address || '').trim(),
                (currency_symbol || '₹').trim(),
                tax,
                threshold,
            ]
        );

        return res.json(result.rows[0]);
    } catch (error) {
        console.error('Update settings error:', error);
        return res.status(500).json({ error: 'Failed to update business settings.' });
    }
});

module.exports = router;
