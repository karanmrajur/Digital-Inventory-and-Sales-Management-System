const express = require('express');
const pool = require('../config/db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
router.use(authenticateToken);

// GET /api/dashboard/summary?range=today|7d|30d
// Aggregates real PostgreSQL data for the main business dashboard.
router.get('/summary', async (req, res) => {
    try {
        const range = req.query.range || '30d';

        let dateFilter = "created_at >= NOW() - INTERVAL '30 days'";
        let chartDays = 30;
        if (range === 'today') {
            dateFilter = "created_at >= DATE_TRUNC('day', NOW())";
            chartDays = 7; // Show 7-day trend on chart even when KPIs filter to Today
        } else if (range === '7d') {
            dateFilter = "created_at >= NOW() - INTERVAL '7 days'";
            chartDays = 7;
        }

        // 1. Revenue & sales count for the selected date range
        const rangeStatsRes = await pool.query(
            `SELECT COALESCE(SUM(total_amount), 0)::numeric(12, 2) AS period_revenue,
                    COUNT(*)::int AS period_sales
             FROM sales
             WHERE ${dateFilter}`
        );

        // 2. Today's revenue specifically (always shown so shop owner sees today's pulse)
        const todayStatsRes = await pool.query(
            `SELECT COALESCE(SUM(total_amount), 0)::numeric(12, 2) AS today_revenue,
                    COUNT(*)::int AS today_sales
             FROM sales
             WHERE created_at >= DATE_TRUNC('day', NOW())`
        );

        // 3. Inventory summary (total products, low stock count, total inventory valuation)
        const inventoryRes = await pool.query(
            `SELECT COUNT(*)::int AS total_products,
                    COALESCE(SUM(stock_quantity), 0)::int AS total_units,
                    COUNT(*) FILTER (WHERE stock_quantity <= min_stock_threshold)::int AS low_stock_count,
                    COALESCE(SUM(stock_quantity * purchase_cost), 0)::numeric(12, 2) AS inventory_cost_value,
                    COALESCE(SUM(stock_quantity * selling_price), 0)::numeric(12, 2) AS inventory_retail_value
             FROM products`
        );

        // 4. Daily revenue chart series
        const chartRes = await pool.query(
            `SELECT TO_CHAR(DATE_TRUNC('day', d.day), 'DD Mon') AS label,
                    COALESCE(SUM(s.total_amount), 0)::numeric(12, 2) AS revenue,
                    COUNT(s.id)::int AS orders
             FROM generate_series(
                 DATE_TRUNC('day', NOW()) - ($1 || ' days')::INTERVAL,
                 DATE_TRUNC('day', NOW()),
                 '1 day'::INTERVAL
             ) AS d(day)
             LEFT JOIN sales s ON DATE_TRUNC('day', s.created_at) = d.day
             GROUP BY d.day
             ORDER BY d.day ASC`,
            [String(chartDays - 1)]
        );

        // 5. Best-selling products in the selected range
        const topProductsRes = await pool.query(
            `SELECT si.product_id, si.product_name,
                    SUM(si.quantity)::int AS units_sold,
                    SUM(si.line_total)::numeric(12, 2) AS revenue
             FROM sale_items si
             JOIN sales s ON s.id = si.sale_id
             WHERE s.${dateFilter}
             GROUP BY si.product_id, si.product_name
             ORDER BY units_sold DESC
             LIMIT 5`
        );

        // 6. Recent transactions
        const recentSalesRes = await pool.query(
            `SELECT s.id, s.invoice_number, s.total_amount, s.payment_method,
                    s.is_demo, s.created_at,
                    COALESCE(c.name, 'Walk-in Customer') AS customer_name
             FROM sales s
             LEFT JOIN customers c ON c.id = s.customer_id
             ORDER BY s.created_at DESC, s.id DESC
             LIMIT 6`
        );

        // 7. Low-stock alert preview
        const lowStockListRes = await pool.query(
            `SELECT id, sku, name, stock_quantity, min_stock_threshold, unit
             FROM products
             WHERE stock_quantity <= min_stock_threshold
             ORDER BY stock_quantity ASC
             LIMIT 5`
        );

        // 8. Recent inventory activity
        const recentActivityRes = await pool.query(
            `SELECT sm.id, sm.change_type, sm.quantity_change, sm.new_stock,
                    sm.note, sm.created_at, p.name AS product_name
             FROM stock_movements sm
             JOIN products p ON p.id = sm.product_id
             ORDER BY sm.created_at DESC, sm.id DESC
             LIMIT 6`
        );

        return res.json({
            range,
            kpis: {
                periodRevenue: Number(rangeStatsRes.rows[0].period_revenue),
                periodSales: rangeStatsRes.rows[0].period_sales,
                todayRevenue: Number(todayStatsRes.rows[0].today_revenue),
                todaySales: todayStatsRes.rows[0].today_sales,
                totalProducts: inventoryRes.rows[0].total_products,
                totalUnits: inventoryRes.rows[0].total_units,
                lowStockCount: inventoryRes.rows[0].low_stock_count,
                inventoryCostValue: Number(inventoryRes.rows[0].inventory_cost_value),
                inventoryRetailValue: Number(inventoryRes.rows[0].inventory_retail_value),
            },
            salesChart: chartRes.rows.map((row) => ({
                label: row.label,
                revenue: Number(row.revenue),
                orders: row.orders,
            })),
            topProducts: topProductsRes.rows,
            recentSales: recentSalesRes.rows,
            lowStockProducts: lowStockListRes.rows,
            recentActivity: recentActivityRes.rows,
        });
    } catch (error) {
        console.error('Dashboard summary error:', error);
        return res.status(500).json({ error: 'Failed to load dashboard summary.' });
    }
});

module.exports = router;
