function EmptyState({ title, description, action, className = '' }) {
  return (
    <div className={`empty-state-box ${className}`.trim()}>
      {title && <p className="empty-state-title">{title}</p>}
      {description && <p className="empty-state-description">{description}</p>}
      {action}
    </div>
  );
}

export default EmptyState;
