const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');
const { convertToCsv } = require('../utils/csvExport');

const router = express.Router();
router.use(authenticateToken);

// GET /api/analytics/reports?period=daily|weekly|monthly
// Generates sales trends, category breakdown, best sellers, profit estimates, and inventory valuation.
router.get('/reports', async (req, res) => {
    try {
        const period = req.query.period || 'daily';

        let trendQuery;
        if (period === 'weekly') {
            trendQuery = `
                SELECT TO_CHAR(DATE_TRUNC('week', created_at), 'DD Mon') AS label,
                       COUNT(*)::int AS sales_count,
                       COALESCE(SUM(total_amount), 0)::numeric(12, 2) AS revenue
                FROM sales
                WHERE created_at >= NOW() - INTERVAL '12 weeks'
                GROUP BY DATE_TRUNC('week', created_at)
                ORDER BY DATE_TRUNC('week', created_at) ASC
            `;
        } else if (period === 'monthly') {
            trendQuery = `
                SELECT TO_CHAR(DATE_TRUNC('month', created_at), 'Mon YYYY') AS label,
                       COUNT(*)::int AS sales_count,
                       COALESCE(SUM(total_amount), 0)::numeric(12, 2) AS revenue
                FROM sales
                WHERE created_at >= NOW() - INTERVAL '12 months'
                GROUP BY DATE_TRUNC('month', created_at)
                ORDER BY DATE_TRUNC('month', created_at) ASC
            `;
        } else {
            trendQuery = `
                SELECT TO_CHAR(DATE_TRUNC('day', created_at), 'DD Mon') AS label,
                       COUNT(*)::int AS sales_count,
                       COALESCE(SUM(total_amount), 0)::numeric(12, 2) AS revenue
                FROM sales
                WHERE created_at >= NOW() - INTERVAL '30 days'
                GROUP BY DATE_TRUNC('day', created_at)
                ORDER BY DATE_TRUNC('day', created_at) ASC
            `;
        }

        const [trendRes, categoryRes, topProductsRes, totalsRes, valuationRes] = await Promise.all([
            pool.query(trendQuery),
            pool.query(`
                SELECT COALESCE(c.name, 'Uncategorized') AS category,
                       COALESCE(SUM(si.quantity), 0)::int AS units_sold,
                       COALESCE(SUM(si.line_total), 0)::numeric(12, 2) AS revenue
                FROM sale_items si
                JOIN products p ON p.id = si.product_id
                LEFT JOIN categories c ON c.id = p.category_id
                GROUP BY COALESCE(c.name, 'Uncategorized')
                ORDER BY revenue DESC
            `),
            pool.query(`
                SELECT si.product_name,
                       SUM(si.quantity)::int AS units_sold,
                       SUM(si.line_total)::numeric(12, 2) AS revenue,
                       SUM((si.unit_price - si.purchase_cost) * si.quantity)::numeric(12, 2) AS estimated_profit
                FROM sale_items si
                GROUP BY si.product_name
                ORDER BY revenue DESC
                LIMIT 8
            `),
            pool.query(`
                SELECT COUNT(DISTINCT s.id)::int AS total_sales_count,
                       COALESCE(SUM(s.total_amount), 0)::numeric(12, 2) AS total_revenue,
                       COALESCE(SUM(s.tax_amount), 0)::numeric(12, 2) AS total_tax_collected
                FROM sales s
            `),
            pool.query(`
                SELECT COALESCE(SUM(stock_quantity * purchase_cost), 0)::numeric(12, 2) AS cost_valuation,
                       COALESCE(SUM(stock_quantity * selling_price), 0)::numeric(12, 2) AS retail_valuation
                FROM products
            `),
        ]);

        // Calculate estimated gross profit from line items (selling price - purchase cost)
        const profitRes = await pool.query(`
            SELECT COALESCE(SUM((unit_price - purchase_cost) * quantity), 0)::numeric(12, 2) AS gross_profit
            FROM sale_items
        `);

        return res.json({
            period,
            summary: {
                totalSalesCount: totalsRes.rows[0].total_sales_count,
                totalRevenue: Number(totalsRes.rows[0].total_revenue),
                totalTaxCollected: Number(totalsRes.rows[0].total_tax_collected),
                estimatedProfit: Number(profitRes.rows[0].gross_profit),
                inventoryCostValuation: Number(valuationRes.rows[0].cost_valuation),
                inventoryRetailValuation: Number(valuationRes.rows[0].retail_valuation),
            },
            revenueTrend: trendRes.rows.map((r) => ({
                label: r.label,
                salesCount: r.sales_count,
                revenue: Number(r.revenue),
            })),
            salesByCategory: categoryRes.rows.map((r) => ({
                category: r.category,
                unitsSold: r.units_sold,
                revenue: Number(r.revenue),
            })),
            bestSellingProducts: topProductsRes.rows.map((r) => ({
                productName: r.product_name,
                unitsSold: r.units_sold,
                revenue: Number(r.revenue),
                estimatedProfit: Number(r.estimated_profit),
            })),
        });
    } catch (error) {
        console.error('Analytics report error:', error);
        return res.status(500).json({ error: 'Failed to generate analytics report.' });
    }
});

// GET /api/analytics/export?type=sales|inventory - Export database records as CSV
router.get('/export', async (req, res) => {
    try {
        const type = req.query.type || 'sales';

        if (type === 'inventory') {
            const result = await pool.query(`
                SELECT p.sku, p.name, COALESCE(c.name, 'Uncategorized') AS category,
                       p.purchase_cost, p.selling_price, p.stock_quantity,
                       p.min_stock_threshold, p.unit,
                       (p.stock_quantity * p.purchase_cost)::numeric(12, 2) AS stock_value,
                       CASE WHEN p.stock_quantity <= p.min_stock_threshold THEN 'Low Stock' ELSE 'In Stock' END AS status
                FROM products p
                LEFT JOIN categories c ON c.id = p.category_id
                ORDER BY p.name ASC
            `);

            const csv = convertToCsv(result.rows, [
                { key: 'sku', label: 'SKU' },
                { key: 'name', label: 'Product Name' },
                { key: 'category', label: 'Category' },
                { key: 'purchase_cost', label: 'Purchase Cost' },
                { key: 'selling_price', label: 'Selling Price' },
                { key: 'stock_quantity', label: 'Available Stock' },
                { key: 'min_stock_threshold', label: 'Min Threshold' },
                { key: 'unit', label: 'Unit' },
                { key: 'stock_value', label: 'Cost Valuation' },
                { key: 'status', label: 'Status' },
            ]);

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', 'attachment; filename="inventory-report.csv"');
            return res.send(csv);
        }

        const salesRes = await pool.query(`
            SELECT s.invoice_number,
                   TO_CHAR(s.created_at, 'YYYY-MM-DD HH24:MI') AS sale_date,
                   COALESCE(c.name, 'Walk-in Customer') AS customer_name,
                   s.subtotal, s.tax_rate, s.tax_amount, s.total_amount,
                   s.payment_method,
                   CASE WHEN s.is_demo THEN 'Demo' ELSE 'Live' END AS record_type
            FROM sales s
            LEFT JOIN customers c ON c.id = s.customer_id
            ORDER BY s.created_at DESC
        `);

        const csv = convertToCsv(salesRes.rows, [
            { key: 'invoice_number', label: 'Invoice Number' },
            { key: 'sale_date', label: 'Date' },
            { key: 'customer_name', label: 'Customer' },
            { key: 'subtotal', label: 'Subtotal' },
            { key: 'tax_rate', label: 'Tax Rate (%)' },
            { key: 'tax_amount', label: 'Tax Amount' },
            { key: 'total_amount', label: 'Total Amount' },
            { key: 'payment_method', label: 'Payment Method' },
            { key: 'record_type', label: 'Record Type' },
        ]);

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="sales-report.csv"');
        return res.send(csv);
    } catch (error) {
        console.error('CSV export error:', error);
        return res.status(500).json({ error: 'Failed to export CSV.' });
    }
});

module.exports = router;
