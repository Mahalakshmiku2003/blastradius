function Spinner({ size = 'md', label }) {
  const sizeClass = size === 'sm' ? 'spinner spinner-sm' : 'spinner';

  return (
    <span className="loading-state" role="status" aria-live="polite">
      <span className={sizeClass} aria-hidden="true" />
      {label && <span>{label}</span>}
    </span>
  );
}

export default Spinner;
