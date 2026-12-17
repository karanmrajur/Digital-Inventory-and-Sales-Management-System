const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { convertToCsv } = require('../src/utils/csvExport');
const { authenticateToken, requireAdmin } = require('../src/middleware/auth');

test('convertToCsv escapes commas and quotes properly', () => {
    const rows = [
        { sku: 'EL-101', name: 'Cable, "Fast" USB-C', stock: 42 },
    ];
    const csv = convertToCsv(rows, [
        { key: 'sku', label: 'SKU' },
        { key: 'name', label: 'Product Name' },
        { key: 'stock', label: 'Stock' },
    ]);

    const lines = csv.trim().split('\n');
    assert.equal(lines[0], 'SKU,Product Name,Stock');
    assert.equal(lines[1], 'EL-101,"Cable, ""Fast"" USB-C",42');
});

test('authenticateToken rejects missing Bearer token with 401', () => {
    const req = { headers: {} };
    let statusCode = 0;
    let body = null;
    const res = {
        status(code) {
            statusCode = code;
            return this;
        },
        json(payload) {
            body = payload;
        },
    };

    authenticateToken(req, res, () => {
        throw new Error('next() should not be called');
    });

    assert.equal(statusCode, 401);
    assert.ok(body.error);
});

test('authenticateToken attaches decoded user and requireAdmin enforces role', () => {
    const secret = process.env.JWT_SECRET || 'dev_inventory_secret_change_me';
    const token = jwt.sign({ id: 1, email: 'staff@test.example', role: 'staff' }, secret);

    const req = { headers: { authorization: `Bearer ${token}` } };
    let nextCalled = false;
    authenticateToken(req, {}, () => {
        nextCalled = true;
    });

    assert.equal(nextCalled, true);
    assert.equal(req.user.role, 'staff');

    let forbiddenStatus = 0;
    requireAdmin(
        req,
        {
            status(code) {
                forbiddenStatus = code;
                return this;
            },
            json() {},
        },
        () => {}
    );
    assert.equal(forbiddenStatus, 403);
});
