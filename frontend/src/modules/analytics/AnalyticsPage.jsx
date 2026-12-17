import { useEffect, useState } from 'react';
import { Download, TrendingUp, IndianRupee, Receipt, Layers } from 'lucide-react';
import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
} from 'recharts';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatCard from '../../components/StatCard';

export default function AnalyticsPage() {
    const { settings } = useAuth();
    const currency = settings?.currency_symbol || '₹';

    const [period, setPeriod] = useState('daily');
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        setLoading(true);
        setError('');
        api.get(`/analytics/reports?period=${period}`)
            .then(setReport)
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [period]);

    async function handleExport(type) {
        try {
            const csvText = await api.get(`/analytics/export?type=${type}`);
            const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = `${type}-report.csv`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
        } catch (err) {
            setError(err.message);
        }
    }

    const formatMoney = (val) =>
        `${currency}${Number(val || 0).toLocaleString('en-IN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}`;

    const summary = report?.summary || {};

    return (
        <div>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="toolbar">
                <div className="segmented" role="group" aria-label="Report period">
                    {[
                        { key: 'daily', label: 'Daily (30d)' },
                        { key: 'weekly', label: 'Weekly (12w)' },
                        { key: 'monthly', label: 'Monthly (12m)' },
                    ].map((opt) => (
                        <button
                            key={opt.key}
                            type="button"
                            className={period === opt.key ? 'active' : ''}
                            onClick={() => setPeriod(opt.key)}
                        >
                            {opt.label}
                        </button>
                    ))}
                </div>

                <div className="toolbar-group">
                    <button type="button" className="btn btn-secondary" onClick={() => handleExport('sales')}>
                        <Download size={15} />
                        Export Sales CSV
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={() => handleExport('inventory')}>
                        <Download size={15} />
                        Export Inventory CSV
                    </button>
                </div>
            </div>

            <div className="kpi-grid">
                <StatCard
                    label="Total Revenue"
                    value={formatMoney(summary.totalRevenue)}
                    sub={`Tax collected: ${formatMoney(summary.totalTaxCollected)}`}
                    icon={IndianRupee}
                />
                <StatCard
                    label="Estimated Gross Profit"
                    value={formatMoney(summary.estimatedProfit)}
                    sub="Based on recorded purchase costs"
                    icon={TrendingUp}
                    tone="success"
                />
                <StatCard
                    label="Total Bills Generated"
                    value={summary.totalSalesCount ?? 0}
                    sub="All completed invoices"
                    icon={Receipt}
                />
                <StatCard
                    label="Inventory Cost Valuation"
                    value={formatMoney(summary.inventoryCostValuation)}
                    sub={`Retail worth: ${formatMoney(summary.inventoryRetailValuation)}`}
                    icon={Layers}
                />
            </div>

            {loading && !report ? (
                <div className="panel panel-body">
                    <div className="skeleton-line" />
                </div>
            ) : (
                <>
                    <div className="two-col-grid">
                        <section className="panel">
                            <div className="panel-header">
                                <h2 className="panel-title">Revenue Trend ({period})</h2>
                            </div>
                            <div className="panel-body" style={{ height: '290px' }}>
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={report?.revenueTrend || []}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e4e1d8" />
                                        <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#71717a' }} />
                                        <YAxis tick={{ fontSize: 12, fill: '#71717a' }} />
                                        <Tooltip formatter={(val) => [formatMoney(val), 'Revenue']} />
                                        <Bar dataKey="revenue" fill="#0f766e" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </section>

                        <section className="panel">
                            <div className="panel-header">
                                <h2 className="panel-title">Sales by Category</h2>
                            </div>
                            <div className="table-wrap">
                                <table>
                                    <thead>
                                        <tr>
                                            <th>Category</th>
                                            <th className="num">Units</th>
                                            <th className="num">Revenue</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {(report?.salesByCategory || []).map((row) => (
                                            <tr key={row.category}>
                                                <td>{row.category}</td>
                                                <td className="num">{row.unitsSold}</td>
                                                <td className="num" style={{ fontWeight: 600 }}>
                                                    {formatMoney(row.revenue)}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </section>
                    </div>

                    <section className="panel">
                        <div className="panel-header">
                            <h2 className="panel-title">Top Products & Profit Breakdown</h2>
                        </div>
                        <div className="table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Product Name</th>
                                        <th className="num">Units Sold</th>
                                        <th className="num">Revenue</th>
                                        <th className="num">Est. Gross Profit</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(report?.bestSellingProducts || []).map((item) => (
                                        <tr key={item.productName}>
                                            <td style={{ fontWeight: 500 }}>{item.productName}</td>
                                            <td className="num">{item.unitsSold}</td>
                                            <td className="num">{formatMoney(item.revenue)}</td>
                                            <td className="num" style={{ color: 'var(--success)', fontWeight: 600 }}>
                                                {formatMoney(item.estimatedProfit)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </section>
                </>
            )}
        </div>
    );
}
