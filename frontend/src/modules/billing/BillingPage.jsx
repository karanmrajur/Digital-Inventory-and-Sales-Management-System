import { useEffect, useState } from 'react';
import { Search, Plus, Minus, Trash2, Receipt } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import StatusBadge from '../../components/StatusBadge';
import InvoiceModal from './InvoiceModal';

export default function BillingPage({ onLowStockSync }) {
    const { settings } = useAuth();
    const currency = settings?.currency_symbol || '₹';

    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState('');
    const [cart, setCart] = useState([]);
    const [customerId, setCustomerId] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('UPI');
    const [taxRate, setTaxRate] = useState(Number(settings?.default_tax_rate ?? 18));
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [completedInvoice, setCompletedInvoice] = useState(null);

    async function loadBillingData() {
        setLoading(true);
        try {
            const [prodRes, custRes] = await Promise.all([
                api.get('/products'),
                api.get('/customers'),
            ]);
            setProducts(prodRes);
            setCustomers(custRes);
            if (custRes.length > 0 && !customerId) {
                setCustomerId(String(custRes[0].id));
            }
            if (onLowStockSync) {
                onLowStockSync(prodRes.filter((p) => p.is_low_stock).length);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadBillingData();
    }, []);

    function addToCart(product) {
        setError('');
        setCart((prev) => {
            const existing = prev.find((item) => item.productId === product.id);
            if (existing) {
                if (existing.quantity >= product.stock_quantity) {
                    setError(`Only ${product.stock_quantity} ${product.unit} of "${product.name}" available.`);
                    return prev;
                }
                return prev.map((item) =>
                    item.productId === product.id
                        ? { ...item, quantity: item.quantity + 1 }
                        : item
                );
            }
            return [
                ...prev,
                {
                    productId: product.id,
                    name: product.name,
                    price: Number(product.selling_price),
                    maxStock: product.stock_quantity,
                    unit: product.unit,
                    quantity: 1,
                },
            ];
        });
    }

    function updateQuantity(productId, delta) {
        setError('');
        setCart((prev) =>
            prev
                .map((item) => {
                    if (item.productId !== productId) return item;
                    const nextQty = item.quantity + delta;
                    if (nextQty > item.maxStock) {
                        setError(`Cannot exceed available stock (${item.maxStock} ${item.unit}).`);
                        return item;
                    }
                    return { ...item, quantity: nextQty };
                })
                .filter((item) => item.quantity > 0)
        );
    }

    function removeFromCart(productId) {
        setCart((prev) => prev.filter((item) => item.productId !== productId));
    }

    // Calculate subtotal, GST tax, and final payable amount from the active cart
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const taxAmount = (subtotal * Number(taxRate || 0)) / 100;
    const grandTotal = subtotal + taxAmount;

    async function handleCheckout(e) {
        e.preventDefault();
        if (cart.length === 0) {
            setError('Add at least one product to generate an invoice.');
            return;
        }
        setError('');
        setSubmitting(true);
        try {
            const sale = await api.post('/sales', {
                customerId: customerId ? Number(customerId) : null,
                taxRate: Number(taxRate),
                paymentMethod,
                items: cart.map((item) => ({
                    productId: item.productId,
                    quantity: item.quantity,
                })),
            });

            // Fetch full invoice details (including customer name) for the print modal
            const fullInvoice = await api.get(`/sales/${sale.id}`);
            setCompletedInvoice(fullInvoice);
            setCart([]);
            loadBillingData();
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    const filteredProducts = products.filter((p) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
    });

    return (
        <div className="billing-layout">
            <section className="panel">
                <div className="panel-header">
                    <h2 className="panel-title">Select Products</h2>
                    <div style={{ position: 'relative', width: '240px' }}>
                        <Search
                            size={15}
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
                            style={{ paddingLeft: '2rem', minHeight: '34px' }}
                            placeholder="Search SKU or name..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                </div>

                <div className="panel-body">
                    {loading ? (
                        <div className="skeleton-line" />
                    ) : (
                        <div className="product-picker-grid">
                            {filteredProducts.map((product) => (
                                <button
                                    key={product.id}
                                    type="button"
                                    className="product-tile"
                                    disabled={product.stock_quantity === 0}
                                    onClick={() => addToCart(product)}
                                >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: '0.35rem' }}>
                                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{product.sku}</span>
                                        <StatusBadge
                                            variant={
                                                product.stock_quantity === 0
                                                    ? 'danger'
                                                    : product.is_low_stock
                                                      ? 'warning'
                                                      : 'success'
                                            }
                                        >
                                            {product.stock_quantity} left
                                        </StatusBadge>
                                    </div>
                                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>
                                        {product.name}
                                    </div>
                                    <div style={{ fontWeight: 700, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                                        {currency}{Number(product.selling_price).toFixed(2)}
                                    </div>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </section>

            <section className="panel">
                <div className="panel-header">
                    <h2 className="panel-title">Current Bill</h2>
                    {cart.length > 0 && (
                        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setCart([])}>
                            Clear
                        </button>
                    )}
                </div>

                <form onSubmit={handleCheckout} className="panel-body">
                    {error && <div className="alert alert-error">{error}</div>}

                    <div className="form-grid" style={{ marginBottom: '1rem' }}>
                        <div className="field full">
                            <label htmlFor="bill-customer">Customer</label>
                            <select
                                id="bill-customer"
                                className="select"
                                value={customerId}
                                onChange={(e) => setCustomerId(e.target.value)}
                            >
                                <option value="">Walk-in Customer</option>
                                {customers.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name} {c.phone ? `(${c.phone})` : ''}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="field">
                            <label htmlFor="bill-payment">Payment Method</label>
                            <select
                                id="bill-payment"
                                className="select"
                                value={paymentMethod}
                                onChange={(e) => setPaymentMethod(e.target.value)}
                            >
                                <option value="UPI">UPI</option>
                                <option value="Cash">Cash</option>
                                <option value="Card">Card</option>
                                <option value="Bank Transfer">Bank Transfer</option>
                            </select>
                        </div>

                        <div className="field">
                            <label htmlFor="bill-tax">GST / Tax (%)</label>
                            <input
                                id="bill-tax"
                                type="number"
                                min="0"
                                max="100"
                                step="0.5"
                                className="input"
                                value={taxRate}
                                onChange={(e) => setTaxRate(e.target.value)}
                            />
                        </div>
                    </div>

                    {cart.length === 0 ? (
                        <div
                            style={{
                                padding: '2rem 1rem',
                                textAlign: 'center',
                                color: 'var(--text-muted)',
                                border: '1px dashed var(--border-strong)',
                                borderRadius: 'var(--radius-sm)',
                                marginBottom: '1rem',
                                fontSize: '0.88rem',
                            }}
                        >
                            Click products on the left to add them to this bill.
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1rem' }}>
                            {cart.map((item) => (
                                <div
                                    key={item.productId}
                                    style={{
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'space-between',
                                        gap: '0.5rem',
                                        padding: '0.6rem 0.75rem',
                                        backgroundColor: 'var(--bg-subtle)',
                                        borderRadius: 'var(--radius-sm)',
                                    }}
                                >
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.name}</div>
                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                                            {currency}{item.price.toFixed(2)} × {item.quantity} ={' '}
                                            <strong>{currency}{(item.price * item.quantity).toFixed(2)}</strong>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => updateQuantity(item.productId, -1)}
                                            aria-label={`Decrease ${item.name}`}
                                        >
                                            <Minus size={13} />
                                        </button>
                                        <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: 600 }}>
                                            {item.quantity}
                                        </span>
                                        <button
                                            type="button"
                                            className="btn btn-secondary btn-sm"
                                            onClick={() => updateQuantity(item.productId, 1)}
                                            aria-label={`Increase ${item.name}`}
                                        >
                                            <Plus size={13} />
                                        </button>
                                        <button
                                            type="button"
                                            className="btn btn-danger btn-sm"
                                            onClick={() => removeFromCart(item.productId)}
                                            aria-label={`Remove ${item.name}`}
                                        >
                                            <Trash2 size={13} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    <div
                        style={{
                            borderTop: '1px solid var(--border-color)',
                            paddingTop: '0.9rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '0.4rem',
                            fontSize: '0.9rem',
                        }}
                    >
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                            <span className="num">{currency}{subtotal.toFixed(2)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Tax ({Number(taxRate || 0)}%)</span>
                            <span className="num">{currency}{taxAmount.toFixed(2)}</span>
                        </div>
                        <div
                            style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                fontWeight: 700,
                                fontSize: '1.1rem',
                                paddingTop: '0.4rem',
                                borderTop: '1px solid var(--border-strong)',
                            }}
                        >
                            <span>Total Payable</span>
                            <span className="num">{currency}{grandTotal.toFixed(2)}</span>
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={submitting || cart.length === 0}
                        style={{ width: '100%', marginTop: '1rem' }}
                    >
                        <Receipt size={16} />
                        {submitting ? 'Generating Invoice...' : 'Complete Sale & Generate Invoice'}
                    </button>
                </form>
            </section>

            {completedInvoice && (
                <InvoiceModal
                    sale={completedInvoice}
                    onClose={() => setCompletedInvoice(null)}
                />
            )}
        </div>
    );
}
