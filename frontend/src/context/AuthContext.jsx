import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [settings, setSettings] = useState({
        business_name: 'Aarav General & Electronics',
        currency_symbol: '₹',
        default_tax_rate: 18,
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const token = localStorage.getItem('auth_token');
        if (!token) {
            setLoading(false);
            return;
        }

        Promise.all([api.get('/auth/me'), api.get('/settings')])
            .then(([meRes, settingsRes]) => {
                setUser(meRes.user);
                if (settingsRes) setSettings(settingsRes);
            })
            .catch(() => {
                localStorage.removeItem('auth_token');
                setUser(null);
            })
            .finally(() => setLoading(false));
    }, []);

    async function login(email, password) {
        const data = await api.post('/auth/login', { email, password });
        localStorage.setItem('auth_token', data.token);
        setUser(data.user);
        try {
            const settingsRes = await api.get('/settings');
            setSettings(settingsRes);
        } catch {
            // Keep default settings if fetch fails
        }
        return data.user;
    }

    async function register(name, email, password) {
        const data = await api.post('/auth/register', { name, email, password });
        localStorage.setItem('auth_token', data.token);
        setUser(data.user);
        return data.user;
    }

    function logout() {
        localStorage.removeItem('auth_token');
        setUser(null);
    }

    async function refreshSettings() {
        const settingsRes = await api.get('/settings');
        setSettings(settingsRes);
    }

    return (
        <AuthContext.Provider
            value={{ user, settings, loading, login, register, logout, refreshSettings }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    return useContext(AuthContext);
}
