import { useEffect, useState } from 'react';
import { Plus, Search, Pencil, History, X } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import EmptyState from '../../components/EmptyState';

export default function CustomersPage() {
    const { settings } = useAuth();
    const currency = settings?.currency_symbol || '₹';

    const [customers, setCustomers] = useState([]);
    const [search, setSearch] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [editing, setEditing] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: '', phone: '', email: '', address: '' });
    const [historyModal, setHistoryModal] = useState(null);

    async function loadCustomers() {
        setLoading(true);
        try {
            const q = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : '';
            const res = await api.get(`/customers${q}`);
            setCustomers(res);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        loadCustomers();
    }, [search]);

    function openCreate() {
        setEditing(null);
        setForm({ name: '', phone: '', email: '', address: '' });
        setShowForm(true);
    }

    function openEdit(cust) {
        setEditing(cust);
        setForm({
            name: cust.name,
            phone: cust.phone || '',
            email: cust.email || '',
            address: cust.address || '',
        });
        setShowForm(true);
    }

    async function handleSave(e) {
        e.preventDefault();
        setError('');
        try {
            if (editing) {
                await api.put(`/customers/${editing.id}`, form);
            } else {
                await api.post('/customers', form);
            }
            setShowForm(false);
            loadCustomers();
        } catch (err) {
            setError(err.message);
        }
    }

    async function viewHistory(cust) {
        try {
            const sales = await api.get(`/customers/${cust.id}/sales`);
            setHistoryModal({ customer: cust, sales });
        } catch (err) {
            setError(err.message);
        }
    }

    return (
        <div>
            {error && <div className="alert alert-error">{error}</div>}

            <div className="toolbar">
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
                        placeholder="Search by name, phone, or email..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <button type="button" className="btn btn-primary" onClick={openCreate}>
                    <Plus size={16} />
                    Add Customer
                </button>
            </div>

            <section className="panel">
                <div className="table-wrap">
                    {loading ? (
                        <div className="panel-body">
                            <div className="skeleton-line" />
                        </div>
                    ) : customers.length === 0 ? (
                        <EmptyState title="No customers found" description="Add a customer to track their billing history." />
                    ) : (
                        <table>
                            <thead>
                                <tr>
                                    <th>Customer Name</th>
                                    <th>Phone</th>
                                    <th>Email</th>
                                    <th className="num">Orders</th>
                                    <th className="num">Total Spent</th>
                                    <th className="num">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {customers.map((c) => (
                                    <tr key={c.id}>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{c.name}</div>
                                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                                                {c.address || '—'}
                                            </div>
                                        </td>
                                        <td>{c.phone || '—'}</td>
                                        <td>{c.email || '—'}</td>
                                        <td className="num">{c.total_orders}</td>
                                        <td className="num" style={{ fontWeight: 600 }}>
                                            {currency}{Number(c.total_spent).toFixed(2)}
                                        </td>
                                        <td className="num">
                                            <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => viewHistory(c)}
                                                >
                                                    <History size={14} />
                                                    History
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-secondary btn-sm"
                                                    onClick={() => openEdit(c)}
                                                    aria-label={`Edit ${c.name}`}
                                                >
                                                    <Pencil size={14} />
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

            {showForm && (
                <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Customer Form">
                    <div className="modal-card">
                        <div className="modal-header">
                            <h2 className="modal-title">{editing ? 'Edit Customer' : 'Add Customer'}</h2>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowForm(false)}>
                                <X size={16} />
                            </button>
                        </div>
                        <form onSubmit={handleSave}>
                            <div className="modal-body form-grid">
                                <div className="field full">
                                    <label htmlFor="cust-name">Full Name</label>
                                    <input
                                        id="cust-name"
                                        className="input"
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div className="field">
                                    <label htmlFor="cust-phone">Phone</label>
                                    <input
                                        id="cust-phone"
                                        className="input"
                                        value={form.phone}
                                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                                    />
                                </div>
                                <div className="field">
                                    <label htmlFor="cust-email">Email</label>
                                    <input
                                        id="cust-email"
                                        type="email"
                                        className="input"
                                        value={form.email}
                                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                                    />
                                </div>
                                <div className="field full">
                                    <label htmlFor="cust-address">Address</label>
                                    <input
                                        id="cust-address"
                                        className="input"
                                        value={form.address}
                                        onChange={(e) => setForm({ ...form, address: e.target.value })}
                                    />
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>
                                    Cancel
                                </button>
                                <button type="submit" className="btn btn-primary">
                                    Save Customer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {historyModal && (
                <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Customer Purchase History">
                    <div className="modal-card">
                        <div className="modal-header">
                            <h2 className="modal-title">Purchases: {historyModal.customer.name}</h2>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => setHistoryModal(null)}>
                                <X size={16} />
                            </button>
                        </div>
                        <div className="modal-body table-wrap">
                            <table>
                                <thead>
                                    <tr>
                                        <th>Invoice #</th>
                                        <th>Date</th>
                                        <th>Method</th>
                                        <th className="num">Total</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {historyModal.sales.length === 0 ? (
                                        <tr>
                                            <td colSpan="4" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                                                No purchases recorded for this customer yet.
                                            </td>
                                        </tr>
                                    ) : (
                                        historyModal.sales.map((s) => (
                                            <tr key={s.id}>
                                                <td style={{ fontWeight: 600 }}>{s.invoice_number}</td>
                                                <td>{new Date(s.created_at).toLocaleDateString('en-IN')}</td>
                                                <td>{s.payment_method}</td>
                                                <td className="num">{currency}{Number(s.total_amount).toFixed(2)}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
