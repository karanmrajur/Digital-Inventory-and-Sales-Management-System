import { useEffect, useState } from 'react';
import { CheckCircle2, ArrowUpDown } from 'lucide-react';
import { api } from '../../services/api';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import StockAdjustModal from './StockAdjustModal';

export default function LowStockPage({ onLowStockSync }) {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedProduct, setSelectedProduct] = useState(null);

    async function loadAlerts() {
        setLoading(true);
        setError('');
        try {
            const res = await api.get('/products/low-stock');
            setItems(res);
            if (onLowStockSync) onLowStockSync(res.length);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadAlerts();
    }, []);

    return (
        <div>
            {error && <div className="alert alert-error">{error}</div>}

            {items.length > 0 && (
                <div className="alert alert-warning">
                    <strong>{items.length}</strong> {items.length === 1 ? 'product is' : 'products are'} at or below
                    minimum stock threshold. Restock soon to avoid missed sales.
                </div>
            )}

            <section className="panel">
                <div className="panel-header">
                    <h2 className="panel-title">Products Needing Restock</h2>
                </div>
                <div className="table-wrap">
                    {loading ? (
                        <div className="panel-body">
                            <div className="skeleton-line" style={{ marginBottom: '0.75rem' }} />
                            <div className="skeleton-line" style={{ width: '65%' }} />
                        </div>
                    ) : items.length === 0 ? (
                        <EmptyState
                            icon={CheckCircle2}
                            title="All stock levels are healthy"
                            description="No products are currently below their minimum stock threshold."
                        />
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>SKU</th>
                                    <th>Product Name</th>
                                    <th>Category</th>
                                    <th className="num">Available</th>
                                    <th className="num">Min Required</th>
                                    <th className="num">Shortfall</th>
                                    <th>Severity</th>
                                    <th className="num">Action</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id}>
                                        <td style={{ fontWeight: 500 }}>{item.sku}</td>
                                        <td>{item.name}</td>
                                        <td>{item.category_name || 'Uncategorized'}</td>
                                        <td className="num" style={{ fontWeight: 600 }}>
                                            {item.stock_quantity} {item.unit}
                                        </td>
                                        <td className="num">
                                            {item.min_stock_threshold} {item.unit}
                                        </td>
                                        <td className="num">{Math.max(0, item.deficit)}</td>
                                        <td>
                                            <StatusBadge variant={item.stock_quantity === 0 ? 'danger' : 'warning'}>
                                                {item.stock_quantity === 0 ? 'Out of Stock' : 'Low Stock'}
                                            </StatusBadge>
                                        </td>
                                        <td className="num">
                                            <button
                                                type="button"
                                                className="btn btn-primary btn-sm"
                                                onClick={() => setSelectedProduct(item)}
                                            >
                                                <ArrowUpDown size={14} />
                                                Restock
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </section>

            {selectedProduct && (
                <StockAdjustModal
                    product={selectedProduct}
                    onClose={() => setSelectedProduct(null)}
                    onSaved={() => {
                        setSelectedProduct(null);
                        loadAlerts();
                    }}
                />
            )}
        </div>
    );
}
