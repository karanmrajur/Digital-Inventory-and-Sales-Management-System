export default function EmptyState({ icon: Icon, title, description, action }) {
    return (
        <div className="empty-state">
            {Icon && <Icon size={28} color="var(--text-muted)" />}
            <h3>{title}</h3>
            {description && <p>{description}</p>}
            {action}
        </div>
    );
}
