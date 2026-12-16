function GraphLegend({ hasExternals = false }) {
  return (
    <div className="graph-legend" aria-label="Graph node legend">
      <span className="legend-item">
        <span className="legend-swatch swatch-selected" /> Selected
      </span>
      <span className="legend-item">
        <span className="legend-swatch swatch-direct" /> Direct dependent
      </span>
      <span className="legend-item">
        <span className="legend-swatch swatch-transitive" /> Transitive dependent
      </span>
      <span className="legend-item">
        <span className="legend-swatch swatch-cycle" /> Cycle
      </span>
      <span className="legend-item">
        <span className="legend-swatch swatch-default" /> Default
      </span>
      <span className="legend-item">
        <span className="legend-swatch swatch-dimmed" /> Unaffected
      </span>
      {hasExternals && (
        <span className="legend-item">
          <span className="legend-swatch swatch-external" /> External package
        </span>
      )}
    </div>
  );
}

export default GraphLegend;
