import { Menu, Plus } from 'lucide-react';

const PAGE_TITLES = {
    dashboard: 'Business Overview',
    billing: 'Create Bill / POS',
    sales: 'Sales & Invoices',
    customers: 'Customers',
    inventory: 'Product Inventory',
    'low-stock': 'Low-Stock Alerts',
    analytics: 'Sales Reports & Analytics',
    settings: 'Store Settings',
};

export default function Header({ activePage, onOpenMobile, onNavigate }) {
    return (
        <header className="top-header">
            <div className="header-left">
                <button
                    type="button"
                    className="menu-toggle"
                    onClick={onOpenMobile}
                    aria-label="Open navigation menu"
                >
                    <Menu size={20} />
                </button>
                <h1 className="page-title">{PAGE_TITLES[activePage] || 'VyaparLedger'}</h1>
            </div>

            {activePage !== 'billing' && (
                <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onNavigate('billing')}
                >
                    <Plus size={15} />
                    New Bill
                </button>
            )}
        </header>
    );
}
