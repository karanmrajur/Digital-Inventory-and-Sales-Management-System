import { useState } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';

export default function Layout({ activePage, onNavigate, lowStockCount, children }) {
    const [mobileOpen, setMobileOpen] = useState(false);

    return (
        <div className="app-shell">
            <Sidebar
                activePage={activePage}
                onNavigate={onNavigate}
                lowStockCount={lowStockCount}
                mobileOpen={mobileOpen}
                onCloseMobile={() => setMobileOpen(false)}
            />
            <div className="main-area">
                <Header
                    activePage={activePage}
                    onOpenMobile={() => setMobileOpen(true)}
                    onNavigate={onNavigate}
                />
                <main className="page-content">{children}</main>
            </div>
        </div>
    );
}
