import { useEffect, useState } from 'react';
import { Search, FileText } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import InvoiceModal from './InvoiceModal';

export default function SalesHistoryPage() {
    const { settings } = useAuth();
    const currency = settings?.currency_symbol || '₹';

    const [sales, setSales] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedInvoice, setSelectedInvoice] = useState(null);

    useEffect(() => {
        setLoading(true);
        const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
        api.get(`/sales${query}`)
            .then(setSales)
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [search]);

    async function openInvoice(saleId) {
        try {
            const detail = await api.get(`/sales/${saleId}`);
            setSelectedInvoice(detail);
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <div>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="toolbar">
                <div style={{ position: 'relative', width: '100%', maxWidth: '340px' }}>
                    <Search
                        size={16}
                        style={{
                            position: 'absolute',
                            left: '10px',
                            top: '50%',
                            transform: 'translateY(-50%)',
                            color: 'var(--text-muted)',
                        }}
                    />
                    <input
                        className="input"
                        style={{ paddingLeft: '2rem' }}
                        placeholder="Search by invoice # or customer..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            <section className="panel">
                <div className="table-wrap">
                    {loading ? (
                        <div className="panel-body">
                            <div className="skeleton-line" />
                        </div>
                    ) : sales.length === 0 ? (
                        <EmptyState
                            title="No invoices found"
                            description="Completed sales will appear here automatically."
                        />
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Invoice #</th>
                                    <th>Date</th>
                                    <th>Customer</th>
                                    <th>Method</th>
                                    <th className="num">Items</th>
                                    <th className="num">Tax</th>
                                    <th className="num">Total</th>
                                    <th className="num">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sales.map((sale) => (
                                    <tr key={sale.id}>
                                        <td style={{ fontWeight: 600 }}>
                                            {sale.invoice_number}{' '}
                                            {sale.is_demo && <StatusBadge variant="neutral">Demo</StatusBadge>}
                                        </td>
                                        <td>{new Date(sale.created_at).toLocaleDateString('en-IN')}</td>
                                        <td>{sale.customer_name}</td>
                                        <td>{sale.payment_method}</td>
                                        <td className="num">{sale.item_count}</td>
                                        <td className="num">{currency}{Number(sale.tax_amount).toFixed(2)}</td>
                                        <td className="num" style={{ fontWeight: 600 }}>
                                            {currency}{Number(sale.total_amount).toFixed(2)}
                                        </td>
                                        <td className="num">
                                            <button
                                                type="button"
                                                className="btn btn-secondary btn-sm"
                                                onClick={() => openInvoice(sale.id)}
                                            >
                                                <FileText size={14} />
                                                View Invoice
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </section>

            {selectedInvoice && (
                <InvoiceModal
                    sale={selectedInvoice}
                    onClose={() => setSelectedInvoice(null)}
                />
            )}
        </div>
    );
}
