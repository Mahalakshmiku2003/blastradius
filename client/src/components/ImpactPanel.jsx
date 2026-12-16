import { Badge, Button, Card, EmptyState, ErrorMessage, Skeleton } from './ui';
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
      <Card as="aside" className="impact-panel">
        <h2>Impact Details</h2>
        <EmptyState
          title="No file selected"
          description="Select a file node in the graph to inspect its blast radius."
        />
      </Card>
    );
  }

  return (
    <Card as="aside" className="impact-panel">
      <h2>Impact Details</h2>
      <p className="selected-file-label">
        Selected: <code className="mono-path">{selectedFile}</code>
      </p>

      {impactLoading && <Skeleton lines={4} />}
      <ErrorMessage message={impactError} onRetry={() => onSelectFile(selectedFile)} />

      {!impactLoading && impact && (
        <div className="impact-body">
          <div className="impact-metrics">
            <Badge variant={impact.risk}>{impact.risk} risk</Badge>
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
            <Button variant="primary" loading={explaining} onClick={onExplain}>
              {explaining ? 'Generating explanation...' : 'Explain impact'}
            </Button>
          </div>

          <ErrorMessage message={explainError} onRetry={onExplain} />

          {latestAnalysis && <AnalysisCard analysis={latestAnalysis} />}
        </div>
      )}
    </Card>
  );
}

export default ImpactPanel;
