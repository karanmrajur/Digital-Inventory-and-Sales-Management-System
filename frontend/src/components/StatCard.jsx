export default function StatCard({ label, value, sub, icon: Icon, tone = 'default' }) {
    const valueColor =
        tone === 'warning'
            ? 'var(--warning)'
            : tone === 'danger'
              ? 'var(--danger)'
              : tone === 'success'
                ? 'var(--success)'
                : 'var(--text-primary)';

    return (
        <div className="stat-card">
            <div className="stat-label">
                <span>{label}</span>
                {Icon && <Icon size={16} color="var(--text-muted)" />}
            </div>
            <div className="stat-value" style={{ color: valueColor }}>
                {value}
            </div>
            {sub && <div className="stat-sub">{sub}</div>}
        </div>
    );
}
