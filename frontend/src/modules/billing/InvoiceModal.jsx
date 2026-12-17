import { Printer, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function InvoiceModal({ sale, onClose }) {
    const { settings } = useAuth();
    const currency = settings?.currency_symbol || '₹';

    if (!sale) return null;

    return (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Invoice Preview">
            <div className="modal-card" style={{ maxWidth: '640px' }}>
                <div className="modal-header no-print">
                    <h2 className="modal-title">Invoice {sale.invoice_number}</h2>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>
                            <Printer size={14} />
                            Print / Save PDF
                        </button>
                        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Close">
                            <X size={16} />
                        </button>
                    </div>
                </div>

                <div className="modal-body" style={{ padding: '1.5rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.25rem' }}>
                        <div>
                            <div style={{ fontWeight: 700, fontSize: '1.15rem' }}>{settings?.business_name}</div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                {settings?.business_address}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                {settings?.business_phone} · {settings?.business_email}
                            </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                            <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{sale.invoice_number}</div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                Date: {new Date(sale.created_at).toLocaleString('en-IN')}
                            </div>
                            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                                Payment: {sale.payment_method}
                            </div>
                        </div>
                    </div>

                    <div
                        style={{
                            padding: '0.75rem 1rem',
                            backgroundColor: 'var(--bg-subtle)',
                            borderRadius: 'var(--radius-sm)',
                            marginBottom: '1.25rem',
                            fontSize: '0.85rem',
                        }}
                    >
                        <strong>Billed To:</strong> {sale.customer_name || 'Walk-in Customer'}
                        {sale.customer_phone ? ` · ${sale.customer_phone}` : ''}
                    </div>

                    <div className="table-wrap" style={{ marginBottom: '1.25rem' }}>
                        <table>
                            <thead>
                                <tr>
                                    <th>Item</th>
                                    <th className="num">Qty</th>
                                    <th className="num">Rate</th>
                                    <th className="num">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                {(sale.items || []).map((item, idx) => (
                                    <tr key={item.id || idx}>
                                        <td>{item.product_name || item.productName}</td>
                                        <td className="num">{item.quantity}</td>
                                        <td className="num">
                                            {currency}{Number(item.unit_price ?? item.unitPrice).toFixed(2)}
                                        </td>
                                        <td className="num">
                                            {currency}{Number(item.line_total ?? item.lineTotal).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        <div style={{ width: '240px', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Subtotal</span>
                                <span className="num">{currency}{Number(sale.subtotal).toFixed(2)}</span>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>
                                    GST ({Number(sale.tax_rate).toFixed(1)}%)
                                </span>
                                <span className="num">{currency}{Number(sale.tax_amount).toFixed(2)}</span>
                            </div>
                            <div
                                style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    paddingTop: '0.5rem',
                                    marginTop: '0.25rem',
                                    borderTop: '1px solid var(--border-strong)',
                                    fontWeight: 700,
                                    fontSize: '1.05rem',
                                }}
                            >
                                <span>Grand Total</span>
                                <span className="num">{currency}{Number(sale.total_amount).toFixed(2)}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
