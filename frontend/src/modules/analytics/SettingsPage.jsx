import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function SettingsPage() {
    const { user, refreshSettings } = useAuth();
    const isAdmin = user?.role === 'admin';

    const [form, setForm] = useState({
        business_name: '',
        business_phone: '',
        business_email: '',
        business_address: '',
        currency_symbol: '₹',
        default_tax_rate: 18,
        default_low_stock_threshold: 10,
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    useEffect(() => {
        api.get('/settings')
            .then(setForm)
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, []);

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setSuccess('');
        setSaving(true);
        try {
            await api.put('/settings', form);
            await refreshSettings();
            setSuccess('Business settings updated successfully.');
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return (
            <div className="panel panel-body">
                <div className="skeleton-line" />
            </div>
        );
    }

    return (
        <section className="panel" style={{ maxWidth: '720px' }}>
            <div className="panel-header">
                <h2 className="panel-title">Business & Tax Configuration</h2>
            </div>

            <form onSubmit={handleSubmit} className="panel-body">
                {!isAdmin && (
                    <div className="alert alert-warning">
                        You are signed in as staff. Only an admin account can save changes to store settings.
                    </div>
                )}
                {error && <div className="alert alert-error">{error}</div>}
                {success && <div className="alert alert-success">{success}</div>}

                <div className="form-grid">
                    <div className="field full">
                        <label htmlFor="set-name">Business / Shop Name</label>
                        <input
                            id="set-name"
                            className="input"
                            value={form.business_name}
                            onChange={(e) => setForm({ ...form, business_name: e.target.value })}
                            disabled={!isAdmin}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="set-phone">Contact Phone</label>
                        <input
                            id="set-phone"
                            className="input"
                            value={form.business_phone}
                            onChange={(e) => setForm({ ...form, business_phone: e.target.value })}
                            disabled={!isAdmin}
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="set-email">Contact Email</label>
                        <input
                            id="set-email"
                            type="email"
                            className="input"
                            value={form.business_email}
                            onChange={(e) => setForm({ ...form, business_email: e.target.value })}
                            disabled={!isAdmin}
                        />
                    </div>

                    <div className="field full">
                        <label htmlFor="set-address">Store Address</label>
                        <input
                            id="set-address"
                            className="input"
                            value={form.business_address}
                            onChange={(e) => setForm({ ...form, business_address: e.target.value })}
                            disabled={!isAdmin}
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="set-currency">Currency Symbol</label>
                        <input
                            id="set-currency"
                            className="input"
                            value={form.currency_symbol}
                            onChange={(e) => setForm({ ...form, currency_symbol: e.target.value })}
                            disabled={!isAdmin}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="set-tax">Default GST / Tax Rate (%)</label>
                        <input
                            id="set-tax"
                            type="number"
                            step="0.5"
                            min="0"
                            max="100"
                            className="input"
                            value={form.default_tax_rate}
                            onChange={(e) => setForm({ ...form, default_tax_rate: e.target.value })}
                            disabled={!isAdmin}
                            required
                        />
                    </div>

                    <div className="field">
                        <label htmlFor="set-threshold">Default Low-Stock Threshold</label>
                        <input
                            id="set-threshold"
                            type="number"
                            min="0"
                            className="input"
                            value={form.default_low_stock_threshold}
                            onChange={(e) => setForm({ ...form, default_low_stock_threshold: e.target.value })}
                            disabled={!isAdmin}
                            required
                        />
                    </div>
                </div>

                {isAdmin && (
                    <div style={{ marginTop: '1.25rem', display: 'flex', justifyContent: 'flex-end' }}>
                        <button type="submit" className="btn btn-primary" disabled={saving}>
                            <Save size={16} />
                            {saving ? 'Saving...' : 'Save Settings'}
                        </button>
                    </div>
                )}
            </form>
        </section>
    );
}
