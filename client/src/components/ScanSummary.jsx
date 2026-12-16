import { Card } from './ui';

function ScanSummary({ scan, selectedCycleIndex, onSelectCycle }) {
  const { stats, skipped = [], unresolved = [], cycles = [] } = scan;

  return (
    <Card>
      <div className="summary-header">
        <div>
          <h1>{scan.name}</h1>
          <p className="subtitle">Click any file node to inspect its blast radius.</p>
        </div>
      </div>

      <div className="summary-stats">
        <div className="stat-pill">
          <span className="stat-label">Files</span>
          <span className="stat-value">{stats?.fileCount ?? 0}</span>
        </div>
        <div className="stat-pill">
          <span className="stat-label">Edges</span>
          <span className="stat-value">{stats?.edgeCount ?? 0}</span>
        </div>
        <div className="stat-pill">
          <span className="stat-label">Cycles</span>
          <span className="stat-value">{stats?.cycleCount ?? 0}</span>
        </div>
        <div className="stat-pill">
          <span className="stat-label">Skipped</span>
          <span className="stat-value">{skipped.length}</span>
        </div>
        <div className="stat-pill">
          <span className="stat-label">Unresolved</span>
          <span className="stat-value">{unresolved.length}</span>
        </div>
      </div>

      {skipped.length > 0 && (
        <details className="summary-details">
          <summary>Skipped files ({skipped.length})</summary>
          <ul>
            {skipped.map((item) => (
              <li key={item.file}>
                <code>{item.file}</code>: {item.reason}
              </li>
            ))}
          </ul>
        </details>
      )}

      {unresolved.length > 0 && (
        <details className="summary-details">
          <summary>Unresolved imports ({unresolved.length})</summary>
          <ul>
            {unresolved.map((item, idx) => (
              <li key={`${item.file}-${item.specifier}-${idx}`}>
                <code>{item.file}</code> → <code>{item.specifier}</code>
              </li>
            ))}
          </ul>
        </details>
      )}

      {cycles.length > 0 && (
        <details className="summary-details">
          <summary>Circular dependencies ({cycles.length})</summary>
          <div className="cycle-list">
            {cycles.map((cycle, index) => {
              const isActive = selectedCycleIndex === index;
              return (
                <button
                  key={cycle.join('->')}
                  type="button"
                  className={`cycle-chip ${isActive ? 'cycle-chip-active' : ''}`}
                  aria-pressed={isActive}
                  onClick={() => onSelectCycle(isActive ? null : index)}
                >
                  {cycle.join(' → ')} → {cycle[0]}
                </button>
              );
            })}
          </div>
        </details>
      )}
    </Card>
  );
}

export default ScanSummary;
