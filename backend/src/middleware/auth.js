const jwt = require('jsonwebtoken');

/**
 * Middleware that verifies the Bearer JWT token on protected API routes.
 * Attaches the decoded user payload (id, name, email, role) to req.user.
 */
function authenticateToken(req, res, next) {
    const authHeader = req.headers.authorization;
    const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : null;

    if (!token) {
        return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }

    const secret = process.env.JWT_SECRET || 'dev_inventory_secret_change_me';

    try {
        const decoded = jwt.verify(token, secret);
        req.user = decoded;
        return next();
    } catch (error) {
        return res.status(401).json({ error: 'Invalid or expired session. Please log in again.' });
    }
}

/**
 * Optional role guard for admin-only operations (e.g., updating global business settings).
 */
function requireAdmin(req, res, next) {
    if (!req.user || req.user.role !== 'admin') {
        return res.status(403).json({ error: 'Admin access is required for this action.' });
    }
    return next();
}

module.exports = {
    authenticateToken,
    requireAdmin,
};
