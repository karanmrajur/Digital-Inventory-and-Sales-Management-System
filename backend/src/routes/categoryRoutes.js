const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/categories - List all categories with product counts
router.get('/', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT c.id, c.name, c.description, c.created_at,
                    COUNT(p.id)::int AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             GROUP BY c.id
             ORDER BY c.name ASC`
        );
        return res.json(result.rows);
    } catch (error) {
        console.error('Get categories error:', error);
        return res.status(500).json({ error: 'Failed to fetch categories.' });
    }
});

// POST /api/categories - Create a new product category
router.post('/', async (req, res) => {
    try {
        const { name, description } = req.body;
        if (!name || !name.trim()) {
            return res.status(400).json({ error: 'Category name is required.' });
        }

        const result = await pool.query(
            `INSERT INTO categories (name, description)
             VALUES ($1, $2)
             RETURNING id, name, description, created_at`,
            [name.trim(), (description || '').trim()]
        );
        return res.status(201).json(result.rows[0]);
    } catch (error) {
        if (error.code === '23505') {
            return res.status(409).json({ error: 'A category with this name already exists.' });
        }
        console.error('Create category error:', error);
        return res.status(500).json({ error: 'Failed to create category.' });
    }
});

// DELETE /api/categories/:id - Delete a category (products become uncategorized)
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const result = await pool.query('DELETE FROM categories WHERE id = $1 RETURNING id', [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Category not found.' });
        }
        return res.json({ message: 'Category deleted.' });
    } catch (error) {
        console.error('Delete category error:', error);
        return res.status(500).json({ error: 'Failed to delete category.' });
    }
});

module.exports = router;
