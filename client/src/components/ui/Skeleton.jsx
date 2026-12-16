function Skeleton({ lines = 3, className = '' }) {
  const widths = ['100%', '88%', '72%', '94%', '60%'];

  return (
    <div className={`skeleton-stack ${className}`.trim()} aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <div
          key={index}
          className="skeleton-line"
          style={{ width: widths[index % widths.length] }}
        />
      ))}
    </div>
  );
}

export default Skeleton;
