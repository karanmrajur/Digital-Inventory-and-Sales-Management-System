import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../../services/api';

export default function StockAdjustModal({ product, onClose, onSaved }) {
    const [changeType, setChangeType] = useState('restock');
    const [quantityChange, setQuantityChange] = useState('');
    const [note, setNote] = useState('');
    const [movements, setMovements] = useState([]);
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        api.get(`/products/${product.id}/movements`)
            .then(setMovements)
            .catch(() => setMovements([]));
    }, [product.id]);

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        const qty = Number(quantityChange);
        if (!Number.isInteger(qty) || qty === 0) {
            setError('Enter a non-zero whole number (e.g., 20 or -5).');
            return;
        }

        setSaving(true);
        try {
            await api.patch(`/products/${product.id}/stock`, {
                quantityChange: qty,
                changeType,
                note,
            });
            onSaved();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Adjust Stock">
            <div className="modal-card">
                <div className="modal-header">
                    <h2 className="modal-title">Stock & History: {product.name}</h2>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close">
                        <X size={16} />
                    </button>
                </div>

                <div className="modal-body">
                    <div style={{ marginBottom: '1rem', fontSize: '0.9rem' }}>
                        Current Stock: <strong>{product.stock_quantity} {product.unit}</strong> (Min Threshold: {product.min_stock_threshold})
                    </div>

                    {error && <div className="alert alert-error">{error}</div>}

                    <form onSubmit={handleSubmit} className="form-grid" style={{ marginBottom: '1.25rem' }}>
                        <div className="field">
                            <label htmlFor="adj-type">Movement Type</label>
                            <select
                                id="adj-type"
                                className="select"
                                value={changeType}
                                onChange={(e) => setChangeType(e.target.value)}
                            >
                                <option value="restock">Restock (+)</option>
                                <option value="adjustment">Manual Adjustment (+/-)</option>
                            </select>
                        </div>

                        <div className="field">
                            <label htmlFor="adj-qty">Quantity Change</label>
                            <input
                                id="adj-qty"
                                type="number"
                                className="input"
                                value={quantityChange}
                                onChange={(e) => setQuantityChange(e.target.value)}
                                placeholder="e.g., 15 or -2"
                                required
                            />
                        </div>

                        <div className="field full">
                            <label htmlFor="adj-note">Reason / Supplier Note</label>
                            <input
                                id="adj-note"
                                className="input"
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="e.g., Supplier invoice #882"
                            />
                        </div>

                        <div className="field full" style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                            <button type="submit" className="btn btn-primary" disabled={saving}>
                                {saving ? 'Updating...' : 'Apply Stock Update'}
                            </button>
                        </div>
                    </form>

                    <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                            Recent Stock Movements
                        </div>
                        <div className="table-wrap" style={{ maxHeight: '200px', overflowY: 'auto' }}>
                            <table>
                                <thead>
                                    <tr>
                                        <th>Type</th>
                                        <th className="num">Change</th>
                                        <th className="num">After</th>
                                        <th>Note</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {movements.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                                                No movements logged yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        movements.map((m) => (
                                            <tr key={m.id}>
                                                <td style={{ textTransform: 'capitalize' }}>{m.change_type}</td>
                                                <td className="num">
                                                    {m.quantity_change > 0 ? `+${m.quantity_change}` : m.quantity_change}
                                                </td>
                                                <td className="num">{m.new_stock}</td>
                                                <td>{m.note || '—'}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
