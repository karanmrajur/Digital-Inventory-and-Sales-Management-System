import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, Trash2, ArrowUpDown, FolderPlus } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import ProductModal from './ProductModal';
import StockAdjustModal from './StockAdjustModal';

export default function InventoryPage({ onLowStockSync }) {
    const { settings } = useAuth();
    const currency = settings?.currency_symbol || '₹';

    const [products, setProducts] = useState([]);
    const [categories, setCategories] = useState([]);
    const [search, setSearch] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    const [editingProduct, setEditingProduct] = useState(null);
    const [showAddModal, setShowAddModal] = useState(false);
    const [stockProduct, setStockProduct] = useState(null);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [showCatForm, setShowCatForm] = useState(false);

    async function loadInventory() {
        setLoading(true);
        setError('');
        try {
            const params = new URLSearchParams();
            if (search.trim()) params.set('search', search.trim());
            if (selectedCategory) params.set('categoryId', selectedCategory);

            const [prodRes, catRes] = await Promise.all([
                api.get(`/products?${params.toString()}`),
                api.get('/categories'),
            ]);
            setProducts(prodRes);
            setCategories(catRes);
            if (onLowStockSync && !search && !selectedCategory) {
                onLowStockSync(prodRes.filter((p) => p.is_low_stock).length);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadInventory();
    }, [search, selectedCategory]);

    async function handleDelete(product) {
        if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) return;
        setError('');
        setSuccess('');
        try {
            await api.delete(`/products/${product.id}`);
            setSuccess(`Deleted "${product.name}".`);
            loadInventory();
        } catch (err) {
            setError(err.message);
        }
    }

    async function handleAddCategory(e) {
        e.preventDefault();
        if (!newCategoryName.trim()) return;
        try {
            await api.post('/categories', { name: newCategoryName.trim() });
            setNewCategoryName('');
            setShowCatForm(false);
            loadInventory();
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <div>
            {error && <div className="alert alert-error">{error}</div>}
            {success && <div className="alert alert-success">{success}</div>}

            <div className="toolbar">
                <div className="toolbar-group" style={{ flex: 1, minWidth: '240px' }}>
                    <div style={{ position: 'relative', flex: 1, maxWidth: '320px' }}>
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
                            placeholder="Search by product name or SKU..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                    <select
                        className="select"
                        style={{ width: 'auto', minWidth: '180px' }}
                        value={selectedCategory}
                        onChange={(e) => setSelectedCategory(e.target.value)}
                        aria-label="Filter by category"
                    >
                        <option value="">All Categories</option>
                        {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                                {cat.name} ({cat.product_count})
                            </option>
                        ))}
                    </select>
                </div>

                <div className="toolbar-group">
                    <button
                        type="button"
                        className="btn btn-secondary"
                        onClick={() => setShowCatForm((prev) => !prev)}
                    >
                        <FolderPlus size={16} />
                        Add Category
                    </button>
                    <button
                        type="button"
                        className="btn btn-primary"
                        onClick={() => setShowAddModal(true)}
                    >
                        <Plus size={16} />
                        Add Product
                    </button>
                </div>
            </div>

            {showCatForm && (
                <form
                    onSubmit={handleAddCategory}
                    className="panel"
                    style={{ padding: '0.9rem 1rem', marginBottom: '1rem', display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}
                >
                    <input
                        className="input"
                        style={{ maxWidth: '280px' }}
                        placeholder="New category name..."
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        required
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                        Save Category
                    </button>
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowCatForm(false)}>
                        Cancel
                    </button>
                </form>
            )}

            <section className="panel">
                <div className="table-wrap">
                    {loading ? (
                        <div className="panel-body">
                            <div className="skeleton-line" style={{ marginBottom: '0.75rem' }} />
                            <div className="skeleton-line" style={{ width: '80%' }} />
                        </div>
                    ) : products.length === 0 ? (
                        <EmptyState
                            title="No products match your filter"
                            description="Try clearing your search or add a new product to inventory."
                            action={
                                <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAddModal(true)}>
                                    Add Product
                                </button>
                            }
                        />
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>SKU</th>
                                    <th>Product</th>
                                    <th>Category</th>
                                    <th className="num">Cost</th>
                                    <th className="num">Price</th>
                                    <th className="num">Stock</th>
                                    <th>Status</th>
                                    <th className="num">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {products.map((product) => (
                                    <tr key={product.id}>
                                        <td style={{ fontWeight: 500 }}>{product.sku}</td>
                                        <td>
                                            <div>{product.name}</div>
                                            {product.is_demo && (
                                                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                                                    Seeded demo item
                                                </span>
                                            )}
                                        </td>
                                        <td>{product.category_name || 'Uncategorized'}</td>
                                        <td className="num">
                                            {currency}{Number(product.purchase_cost).toFixed(2)}
                                        </td>
                                        <td className="num" style={{ fontWeight: 600 }}>
                                            {currency}{Number(product.selling_price).toFixed(2)}
                                        </td>
                                        <td className="num">
                                            {product.stock_quantity} {product.unit}
                                        </td>
                                        <td>
                                            <StatusBadge
                                                variant={
                                                    product.stock_quantity === 0
                                                        ? 'danger'
                                                        : product.is_low_stock
                                                          ? 'warning'
                                                          : 'success'
                                                }
                                            >
                                                {product.stock_quantity === 0
                                                    ? 'Out of Stock'
                                                    : product.is_low_stock
                                                      ? 'Low Stock'
                                                      : 'In Stock'}
                                            </StatusBadge>
                                        </td>
                                        <td className="num">
                                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => setStockProduct(product)}
                                                    title="Adjust stock & view history"
                                                >
                                                    <ArrowUpDown size={14} />
                                                    Stock
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => setEditingProduct(product)}
                                                    title="Edit product"
                                                    aria-label={`Edit ${product.name}`}
                                                >
                                                    <Pencil size={14} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-danger btn-sm"
                                                    onClick={() => handleDelete(product)}
                                                    title="Delete product"
                                                    aria-label={`Delete ${product.name}`}
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </section>

            {showAddModal && (
                <ProductModal
                    categories={categories}
                    onClose={() => setShowAddModal(false)}
                    onSaved={() => {
                        setShowAddModal(false);
                        setSuccess('Product added to inventory.');
                        loadInventory();
                    }}
                />
            )}

            {editingProduct && (
                <ProductModal
                    product={editingProduct}
                    categories={categories}
                    onClose={() => setEditingProduct(null)}
                    onSaved={() => {
                        setEditingProduct(null);
                        setSuccess('Product updated.');
                        loadInventory();
                    }}
                />
            )}

            {stockProduct && (
                <StockAdjustModal
                    product={stockProduct}
                    onClose={() => setStockProduct(null)}
                    onSaved={() => {
                        setStockProduct(null);
                        setSuccess('Stock quantity updated.');
                        loadInventory();
                    }}
                />
            )}
        </div>
    );
}
