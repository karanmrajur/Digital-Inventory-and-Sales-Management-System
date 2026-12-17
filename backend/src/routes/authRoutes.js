const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

function createToken(user) {
    const secret = process.env.JWT_SECRET || 'dev_inventory_secret_change_me';
    return jwt.sign(
        { id: user.id, name: user.name, email: user.email, role: user.role },
        secret,
        { expiresIn: '7d' }
    );
}

// POST /api/auth/register - Register a new user account
router.post('/register', async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password) {
            return res.status(400).json({ error: 'Name, email, and password are required.' });
        }
        if (password.length < 6) {
            return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existing = await pool.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
        if (existing.rows.length > 0) {
            return res.status(409).json({ error: 'An account with this email already exists.' });
        }

        // First user ever created becomes admin automatically; otherwise default to staff unless specified
        const countRes = await pool.query('SELECT COUNT(*) FROM users');
        const isFirstUser = Number(countRes.rows[0].count) === 0;
        const assignedRole = isFirstUser ? 'admin' : (role === 'admin' ? 'admin' : 'staff');

        const passwordHash = await bcrypt.hash(password, 10);
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role, created_at`,
            [name.trim(), normalizedEmail, passwordHash, assignedRole]
        );

        const user = result.rows[0];
        const token = createToken(user);

        return res.status(201).json({ user, token });
    } catch (error) {
        console.error('Register error:', error);
        return res.status(500).json({ error: 'Failed to register user.' });
    }
});

// POST /api/auth/login - Authenticate user and return JWT token
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required.' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const result = await pool.query(
            'SELECT id, name, email, password_hash, role FROM users WHERE email = $1',
            [normalizedEmail]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const userRecord = result.rows[0];
        const isValidPassword = await bcrypt.compare(password, userRecord.password_hash);
        if (!isValidPassword) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const user = {
            id: userRecord.id,
            name: userRecord.name,
            email: userRecord.email,
            role: userRecord.role,
        };
        const token = createToken(user);

        return res.json({ user, token });
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ error: 'Failed to log in.' });
    }
});

// GET /api/auth/me - Return the currently logged-in user
router.get('/me', authenticateToken, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT id, name, email, role, created_at FROM users WHERE id = $1',
            [req.user.id]
        );
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        return res.json({ user: result.rows[0] });
    } catch (error) {
        console.error('Fetch current user error:', error);
        return res.status(500).json({ error: 'Failed to load profile.' });
    }
});

module.exports = router;
