import LoadingSpinner from './LoadingSpinner';
import ErrorBanner from './ErrorBanner';
import AnalysisCard from './AnalysisCard';

function ImpactPanel({
  selectedFile,
  impact,
  impactLoading,
  impactError,
  latestAnalysis,
  explaining,
  explainError,
  onExplain,
  onSelectFile,
}) {
  if (!selectedFile) {
    return (
      <aside className="card impact-panel">
        <h2>Impact Details</h2>
        <p className="empty-state">Select a file node in the graph to view its blast radius.</p>
      </aside>
    );
  }

  return (
    <aside className="card impact-panel">
      <h2>Impact Details</h2>
      <p className="selected-file-label">
        Selected: <code>{selectedFile}</code>
      </p>

      {impactLoading && <LoadingSpinner label="Computing blast radius..." />}
      <ErrorBanner message={impactError} />

      {!impactLoading && impact && (
        <div className="impact-body">
          <div className="impact-metrics">
            <span className={`risk-badge risk-${impact.risk}`}>{impact.risk} risk</span>
            <span>
              <strong>{impact.affectedCount}</strong> / {impact.totalFiles} files (
              {impact.percentAffected}%)
            </span>
          </div>

          <div className="impact-group">
            <h3>Direct Dependents ({impact.blastRadius.direct.length})</h3>
            {impact.blastRadius.direct.length === 0 ? (
              <p className="empty-state">None</p>
            ) : (
              <ul className="dependent-list">
                {impact.blastRadius.direct.map((file) => (
                  <li key={file}>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => onSelectFile(file)}
                    >
                      {file}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="impact-group">
            <h3>All Affected by Depth ({impact.blastRadius.transitive.length})</h3>
            {impact.blastRadius.transitive.length === 0 ? (
              <p className="empty-state">None</p>
            ) : (
              <ul className="dependent-list">
                {impact.blastRadius.transitive.map((item) => (
                  <li key={item.file}>
                    <button
                      type="button"
                      className="link-button"
                      onClick={() => onSelectFile(item.file)}
                    >
                      {item.file}
                    </button>{' '}
                    <span className="depth-tag">depth {item.depth}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="explain-actions">
            <button
              type="button"
              className="btn btn-primary"
              disabled={explaining}
              onClick={onExplain}
            >
              {explaining ? 'Explaining...' : 'Explain impact'}
            </button>
            {explaining && <LoadingSpinner label="Generating explanation..." />}
          </div>

          <ErrorBanner message={explainError} />

          {latestAnalysis && <AnalysisCard analysis={latestAnalysis} />}
        </div>
      )}
    </aside>
  );
}

export default ImpactPanel;
