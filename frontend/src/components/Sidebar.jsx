import {
    LayoutDashboard,
    Package,
    AlertTriangle,
    Receipt,
    History,
    Users,
    BarChart3,
    Settings,
    LogOut,
    Store,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Overview' },
    { id: 'billing', label: 'New Bill (POS)', icon: Receipt, group: 'Sales' },
    { id: 'sales', label: 'Sales History', icon: History, group: 'Sales' },
    { id: 'customers', label: 'Customers', icon: Users, group: 'Sales' },
    { id: 'inventory', label: 'Inventory', icon: Package, group: 'Stock' },
    { id: 'low-stock', label: 'Low Stock Alerts', icon: AlertTriangle, group: 'Stock', showLowCount: true },
    { id: 'analytics', label: 'Reports & Export', icon: BarChart3, group: 'Insights' },
    { id: 'settings', label: 'Settings', icon: Settings, group: 'Insights' },
];

export default function Sidebar({ activePage, onNavigate, lowStockCount, mobileOpen, onCloseMobile }) {
    const { user, settings, logout } = useAuth();
    const groups = ['Overview', 'Sales', 'Stock', 'Insights'];

    return (
        <>
            <div
                className={`drawer-overlay ${mobileOpen ? 'open' : ''}`}
                onClick={onCloseMobile}
                aria-hidden="true"
            />
            <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
                <div className="sidebar-brand">
                    <div className="brand-mark">
                        <Store size={16} />
                    </div>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {settings?.business_name || 'VyaparLedger'}
                    </span>
                </div>

                <nav className="sidebar-nav">
                    {groups.map((group) => (
                        <div key={group}>
                            <div className="nav-section-label">{group}</div>
                            {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                                const Icon = item.icon;
                                const isActive = activePage === item.id;
                                return (
                                    <button
                                        key={item.id}
                                        type="button"
                                        className={`nav-item ${isActive ? 'active' : ''}`}
                                        onClick={() => {
                                            onNavigate(item.id);
                                            onCloseMobile();
                                        }}
                                    >
                                        <span className="nav-item-left">
                                            <Icon size={17} />
                                            <span>{item.label}</span>
                                        </span>
                                        {item.showLowCount && lowStockCount > 0 && (
                                            <span className="nav-count">{lowStockCount}</span>
                                        )}
                                    </button>
                                );
                            })}
                        </div>
                    ))}
                </nav>

                <div className="sidebar-footer">
                    <div className="user-meta">
                        <div className="user-name">{user?.name}</div>
                        <div className="user-role">{user?.role}</div>
                    </div>
                    <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={logout}
                        title="Sign out"
                        aria-label="Sign out"
                    >
                        <LogOut size={15} />
                    </button>
                </div>
            </aside>
        </>
    );
}
