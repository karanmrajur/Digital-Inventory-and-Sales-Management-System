import { useEffect, useState } from 'react';
import {
    IndianRupee,
    ShoppingBag,
    Package,
    AlertTriangle,
    ArrowRight,
} from 'lucide-react';
import {
    ResponsiveContainer,
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';
import StatusBadge from '../../components/StatusBadge';

export default function DashboardPage({ onNavigate, onLowStockSync }) {
    const { settings } = useAuth();
    const currency = settings?.currency_symbol || '₹';

    const [range, setRange] = useState('30d');
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');

        api.get(`/dashboard/summary?range=${range}`)
            .then((res) => {
                if (!active) return;
                setData(res);
                if (onLowStockSync) {
                    onLowStockSync(res.kpis.lowStockCount);
                }
            })
            .catch((err) => {
                if (!active) return;
                setError(err.message);
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [range]);

    const formatMoney = (val) =>
        `${currency}${Number(val || 0).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    if (loading && !data) {
        return (
            <div className="kpi-grid">
                {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="stat-card">
                        <div className="skeleton-line" style={{ width: '50%', marginBottom: '0.75rem' }} />
                        <div className="skeleton-line" style={{ width: '75%', height: '24px' }} />
                    </div>
                ))}
            </div>
        );
    }

    if (error) {
        return <div className="alert alert-error">{error}</div>;
    }

    const kpis = data?.kpis || {};

    return (
        <div>
            <div className="toolbar">
                <div style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                    Today&apos;s Revenue:{' '}
                    <strong style={{ color: 'var(--text-primary)' }}>
                        {formatMoney(kpis.todayRevenue)}
                    </strong>{' '}
                    ({kpis.todaySales} {kpis.todaySales === 1 ? 'bill' : 'bills'})
                </div>

                <div className="segmented" role="group" aria-label="Dashboard date range">
                    {[
                        { key: 'today', label: 'Today' },
                        { key: '7d', label: 'Last 7 Days' },
                        { key: '30d', label: 'Last 30 Days' },
                    ].map((opt) => (
                        <button
                            key={opt.key}
                            type="button"
                            className={range === opt.key ? 'active' : ''}
                            onClick={() => setRange(opt.key)}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="kpi-grid">
                <StatCard
                    label="Period Revenue"
                    value={formatMoney(kpis.periodRevenue)}
                    sub={`${kpis.periodSales} completed bills`}
                    icon={IndianRupee}
                />
                <StatCard
                    label="Inventory Value (Cost)"
                    value={formatMoney(kpis.inventoryCostValue)}
                    sub={`Retail worth: ${formatMoney(kpis.inventoryRetailValue)}`}
                    icon={ShoppingBag}
                />
                <StatCard
                    label="Total Products"
                    value={kpis.totalProducts}
                    sub={`${kpis.totalUnits} total units in stock`}
                    icon={Package}
                />
                <StatCard
                    label="Low-Stock Alerts"
                    value={kpis.lowStockCount}
                    sub={kpis.lowStockCount > 0 ? 'Needs restocking soon' : 'All stock levels healthy'}
                    icon={AlertTriangle}
                    tone={kpis.lowStockCount > 0 ? 'warning' : 'success'}
                />
            </div>

            <div className="two-col-grid">
                <section className="panel">
                    <div className="panel-header">
                        <h2 className="panel-title">Sales Revenue Trend</h2>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onNavigate('analytics')}
                        >
                            Full Reports <ArrowRight size={14} />
                        </button>
                    </div>
                    <div className="panel-body" style={{ height: '280px' }}>
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data?.salesChart || []}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e4e1d8" />
                                <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#71717a' }} />
                                <YAxis tick={{ fontSize: 12, fill: '#71717a' }} />
                                <Tooltip
                                    formatter={(value) => [formatMoney(value), 'Revenue']}
                                    contentStyle={{
                                        borderRadius: '8px',
                                        border: '1px solid #e4e1d8',
                                        fontSize: '0.85rem',
                                    }}
                                />
                                <Area
                                    type="monotone"
                                    dataKey="revenue"
                                    stroke="#0f766e"
                                    strokeWidth={2}
                                    fill="#e6f4f1"
                                />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                <section className="panel">
                    <div className="panel-header">
                        <h2 className="panel-title">Best-Selling Products</h2>
                    </div>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Product</th>
                                    <th className="num">Units</th>
                                    <th className="num">Revenue</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.topProducts || []).length === 0 ? (
                                    <tr>
                                        <td colSpan="3" style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                                            No sales recorded in this period.
                                        </td>
                                    </tr>
                                ) : (
                                    data.topProducts.map((item) => (
                                        <tr key={item.product_id}>
                                            <td>{item.product_name}</td>
                                            <td className="num">{item.units_sold}</td>
                                            <td className="num">{formatMoney(item.revenue)}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>

            <div className="equal-two-col">
                <section className="panel">
                    <div className="panel-header">
                        <h2 className="panel-title">Recent Transactions</h2>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onNavigate('sales')}
                        >
                            View All
                        </button>
                    </div>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Invoice</th>
                                    <th>Customer</th>
                                    <th>Method</th>
                                    <th className="num">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.recentSales || []).map((sale) => (
                                    <tr key={sale.id}>
                                        <td style={{ fontWeight: 500 }}>
                                            {sale.invoice_number}{' '}
                                            {sale.is_demo && <StatusBadge variant="neutral">Demo</StatusBadge>}
                                        </td>
                                        <td>{sale.customer_name}</td>
                                        <td>{sale.payment_method}</td>
                                        <td className="num">{formatMoney(sale.total_amount)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>

                <section className="panel">
                    <div className="panel-header">
                        <h2 className="panel-title">Low-Stock & Recent Activity</h2>
                        <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onNavigate('low-stock')}
                        >
                            Restock Queue
                        </button>
                    </div>
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th className="num">Stock</th>
                                    <th className="num">Min</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(data?.lowStockProducts || []).length === 0 ? (
                                    <tr>
                                        <td colSpan="4" style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                                            No products are below minimum stock.
                                        </td>
                                    </tr>
                                ) : (
                                    data.lowStockProducts.map((p) => (
                                        <tr key={p.id}>
                                            <td>{p.name}</td>
                                            <td className="num">{p.stock_quantity}</td>
                                            <td className="num">{p.min_stock_threshold}</td>
                                            <td>
                                                <StatusBadge variant={p.stock_quantity === 0 ? 'danger' : 'warning'}>
                                                    {p.stock_quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                                                </StatusBadge>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    );
}
