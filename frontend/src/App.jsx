import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import LoginPage from './modules/auth/LoginPage';
import DashboardPage from './modules/dashboard/DashboardPage';
import InventoryPage from './modules/inventory/InventoryPage';
import LowStockPage from './modules/inventory/LowStockPage';
import BillingPage from './modules/billing/BillingPage';
import SalesHistoryPage from './modules/billing/SalesHistoryPage';
import CustomersPage from './modules/billing/CustomersPage';
import AnalyticsPage from './modules/analytics/AnalyticsPage';
import SettingsPage from './modules/analytics/SettingsPage';

function AppShell() {
    const { user, loading } = useAuth();
    const [activePage, setActivePage] = useState('dashboard');
    const [lowStockCount, setLowStockCount] = useState(0);
    const [slowWake, setSlowWake] = useState(false);

    useEffect(() => {
        if (!loading) {
            setSlowWake(false);
            return;
        }
        const timer = setTimeout(() => setSlowWake(true), 2500);
        return () => clearTimeout(timer);
    }, [loading]);

    if (loading) {
        return (
            <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: '1.5rem', textAlign: 'center', color: 'var(--text-secondary)' }}>
                <div>
                    <div style={{ fontWeight: 600, color: 'var(--text-primary)', marginBottom: '0.35rem' }}>
                        Loading VyaparLedger...
                    </div>
                    {slowWake && (
                        <div style={{ fontSize: '0.85rem', maxWidth: '380px' }}>
                            Waking up the free-tier backend server after inactivity. This can take 30–50 seconds on the first request.
                        </div>
                    )}
                </div>
            </div>
        );
    }

    if (!user) {
        return <LoginPage />;
    }

    return (
        <Layout activePage={activePage} onNavigate={setActivePage} lowStockCount={lowStockCount}>
            {activePage === 'dashboard' && (
                <DashboardPage onNavigate={setActivePage} onLowStockSync={setLowStockCount} />
            )}
            {activePage === 'inventory' && <InventoryPage onLowStockSync={setLowStockCount} />}
            {activePage === 'low-stock' && <LowStockPage onLowStockSync={setLowStockCount} />}
            {activePage === 'billing' && <BillingPage onLowStockSync={setLowStockCount} />}
            {activePage === 'sales' && <SalesHistoryPage />}
            {activePage === 'customers' && <CustomersPage />}
            {activePage === 'analytics' && <AnalyticsPage />}
            {activePage === 'settings' && <SettingsPage />}
        </Layout>
    );
}

export default function App() {
    return (
        <AuthProvider>
            <AppShell />
        </AuthProvider>
    );
}
