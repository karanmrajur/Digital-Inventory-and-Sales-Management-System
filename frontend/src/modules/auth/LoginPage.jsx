import { useState } from 'react';
import { Store } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function LoginPage() {
    const { login, register } = useAuth();
    const [mode, setMode] = useState('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('admin@aaravstore.example');
    const [password, setPassword] = useState('admin123');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    async function handleSubmit(e) {
        e.preventDefault();
        setError('');
        setSubmitting(true);
        try {
            if (mode === 'login') {
                await login(email, password);
            } else {
                await register(name, email, password);
            }
        } catch (err) {
            setError(err.message);
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div
            style={{
                minHeight: '100vh',
                display: 'grid',
                placeItems: 'center',
                padding: '1.25rem',
                backgroundColor: 'var(--bg-canvas)',
            }}
        >
            <div className="panel" style={{ width: '100%', maxWidth: '420px' }}>
                <div className="panel-body" style={{ padding: '1.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '1.25rem' }}>
                        <div className="brand-mark">
                            <Store size={16} />
                        </div>
                        <div>
                            <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>VyaparLedger</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                                Digital Inventory & Sales Management
                            </div>
                        </div>
                    </div>

                    <div className="segmented" style={{ width: '100%', marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: '1fr 1fr' }}>
                        <button
                            type="button"
                            className={mode === 'login' ? 'active' : ''}
                            onClick={() => {
                                setMode('login');
                                setError('');
                            }}
                        >
                            Sign In
                        </button>
                        <button
                            type="button"
                            className={mode === 'register' ? 'active' : ''}
                            onClick={() => {
                                setMode('register');
                                setEmail('');
                                setPassword('');
                                setError('');
                            }}
                        >
                            Create Account
                        </button>
                    </div>

                    {error && <div className="alert alert-error">{error}</div>}

                    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
                        {mode === 'register' && (
                            <div className="field">
                                <label htmlFor="auth-name">Full Name</label>
                                <input
                                    id="auth-name"
                                    className="input"
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g., Priya Sharma"
                                    required
                                />
                            </div>
                        )}

                        <div className="field">
                            <label htmlFor="auth-email">Email Address</label>
                            <input
                                id="auth-email"
                                className="input"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="name@store.example"
                                required
                            />
                        </div>

                        <div className="field">
                            <label htmlFor="auth-password">Password</label>
                            <input
                                id="auth-password"
                                className="input"
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="At least 6 characters"
                                required
                            />
                        </div>

                        <button type="submit" className="btn btn-primary" disabled={submitting} style={{ marginTop: '0.35rem' }}>
                            {submitting
                                ? 'Please wait...'
                                : mode === 'login'
                                  ? 'Sign In to Dashboard'
                                  : 'Create Staff Account'}
                        </button>
                    </form>

                    {mode === 'login' && (
                        <div
                            style={{
                                marginTop: '1.25rem',
                                paddingTop: '1rem',
                                borderTop: '1px solid var(--border-color)',
                                fontSize: '0.8rem',
                                color: 'var(--text-secondary)',
                            }}
                        >
                            <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Demo Accounts</div>
                            <div>Admin: admin@aaravstore.example / admin123</div>
                            <div>Staff: staff@aaravstore.example / staff123</div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
