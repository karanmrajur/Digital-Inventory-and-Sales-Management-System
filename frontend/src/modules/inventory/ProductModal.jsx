import { useState } from 'react';
import { X } from 'lucide-react';
import { api } from '../../services/api';

export default function ProductModal({ product, categories, onClose, onSaved }) {
    const isEdit = Boolean(product);
    const [form, setForm] = useState({
        sku: product?.sku || '',
        name: product?.name || '',
        category_id: product?.category_id || '',
        purchase_cost: product?.purchase_cost ?? '',
        selling_price: product?.selling_price ?? '',
        stock_quantity: product?.stock_quantity ?? 0,
        min_stock_threshold: product?.min_stock_threshold ?? 10,
        unit: product?.unit || 'pcs',
    });
    const [error, setError] = useState('');
    const [saving, setSaving] = useState(false);

    function handleChange(e) {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
    }

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setSaving(true);
        try {
            const payload = {
                ...form,
                category_id: form.category_id ? Number(form.category_id) : null,
                purchase_cost: Number(form.purchase_cost),
                selling_price: Number(form.selling_price),
                stock_quantity: Number(form.stock_quantity),
                min_stock_threshold: Number(form.min_stock_threshold),
            };

            if (isEdit) {
                await api.put(`/products/${product.id}`, payload);
            } else {
                await api.post('/products', payload);
            }
            onSaved();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit Product' : 'Add Product'}>
            <div className="modal-card">
                <div className="modal-header">
                    <h2 className="modal-title">{isEdit ? 'Edit Product' : 'Add New Product'}</h2>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close modal">
                        <X size={16} />
                    </button>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="modal-body">
                        {error && <div className="alert alert-error">{error}</div>}
                        <div className="form-grid">
                            <div className="field">
                                <label htmlFor="prod-sku">SKU Code</label>
                                <input
                                    id="prod-sku"
                                    name="sku"
                                    className="input"
                                    value={form.sku}
                                    onChange={handleChange}
                                    placeholder="e.g., EL-104"
                                    required
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="prod-category">Category</label>
                                <select
                                    id="prod-category"
                                    name="category_id"
                                    className="select"
                                    value={form.category_id}
                                    onChange={handleChange}
                                >
                                    <option value="">Uncategorized</option>
                                    {categories.map((cat) => (
                                        <option key={cat.id} value={cat.id}>
                                            {cat.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="field full">
                                <label htmlFor="prod-name">Product Name</label>
                                <input
                                    id="prod-name"
                                    name="name"
                                    className="input"
                                    value={form.name}
                                    onChange={handleChange}
                                    placeholder="e.g., Wireless Optical Mouse"
                                    required
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="prod-cost">Purchase Cost</label>
                                <input
                                    id="prod-cost"
                                    name="purchase_cost"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="input"
                                    value={form.purchase_cost}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="prod-price">Selling Price</label>
                                <input
                                    id="prod-price"
                                    name="selling_price"
                                    type="number"
                                    step="0.01"
                                    min="0"
                                    className="input"
                                    value={form.selling_price}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            {!isEdit && (
                                <div className="field">
                                    <label htmlFor="prod-stock">Opening Stock</label>
                                    <input
                                        id="prod-stock"
                                        name="stock_quantity"
                                        type="number"
                                        min="0"
                                        className="input"
                                        value={form.stock_quantity}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>
                            )}

                            <div className="field">
                                <label htmlFor="prod-threshold">Min Stock Alert Threshold</label>
                                <input
                                    id="prod-threshold"
                                    name="min_stock_threshold"
                                    type="number"
                                    min="0"
                                    className="input"
                                    value={form.min_stock_threshold}
                                    onChange={handleChange}
                                    required
                                />
                            </div>

                            <div className="field">
                                <label htmlFor="prod-unit">Unit</label>
                                <input
                                    id="prod-unit"
                                    name="unit"
                                    className="input"
                                    value={form.unit}
                                    onChange={handleChange}
                                    placeholder="pcs, kg, bottle"
                                    required
                                />
                            </div>
                        </div>
                    </div>

                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Product'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
