import { useState } from 'react';
import { getFileBaseName, getFolderPath } from '../utils/graphLayout';
import { Badge, Button, Card, EmptyState, ErrorMessage, Skeleton } from './ui';
import AnalysisCard from './AnalysisCard';

const COLLAPSE_THRESHOLD = 6;

function CollapsibleDependentGroup({ title, items, renderItem, onSelectFile }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = items.length > COLLAPSE_THRESHOLD;
  const visibleItems = isLong && !expanded ? items.slice(0, COLLAPSE_THRESHOLD) : items;

  return (
    <div className="impact-group">
      <h3>
        {title} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p className="empty-state">None</p>
      ) : (
        <>
          <ul className="dependent-list">
            {visibleItems.map((item) => renderItem(item, onSelectFile))}
          </ul>
          {isLong && (
            <button
              type="button"
              className="link-button collapse-toggle"
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? 'Show less' : `Show all ${items.length}`}
            </button>
          )}
        </>
      )}
    </div>
  );
}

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

  const fileName = getFileBaseName(selectedFile);
  const folderPath = getFolderPath(selectedFile);

  const directItems = impact?.blastRadius?.direct || [];
  const indirectItems = (impact?.blastRadius?.transitive || []).filter((item) => item.depth > 1);
  const maxDepth = (impact?.blastRadius?.transitive || []).reduce(
    (max, item) => Math.max(max, item.depth || 0),
    0
  );

  return (
    <Card as="aside" className="impact-panel">
      <div className="impact-panel-header">
        <div className="impact-file-heading" title={selectedFile}>
          <h2 className="impact-file-name">{fileName}</h2>
          {folderPath && <p className="impact-file-folder">{folderPath}</p>}
        </div>
        {impact && (
          <Badge variant={impact.risk} className="badge-lg">
            {impact.risk} risk
          </Badge>
        )}
      </div>

      {impactLoading && <Skeleton lines={4} />}
      <ErrorMessage message={impactError} onRetry={() => onSelectFile(selectedFile)} />

      {!impactLoading && impact && (
        <div className="impact-body">
          <div className="impact-stat-row">
            <div className="impact-stat">
              <span className="impact-stat-label">Affected files</span>
              <span className="impact-stat-value">
                {impact.affectedCount} / {impact.totalFiles}
              </span>
            </div>
            <div className="impact-stat">
              <span className="impact-stat-label">Project %</span>
              <span className="impact-stat-value">{impact.percentAffected}%</span>
            </div>
            <div className="impact-stat">
              <span className="impact-stat-label">Max depth</span>
              <span className="impact-stat-value">{maxDepth}</span>
            </div>
          </div>

          <CollapsibleDependentGroup
            title="Direct"
            items={directItems}
            onSelectFile={onSelectFile}
            renderItem={(file, select) => (
              <li key={file} className="dependent-item">
                <button type="button" className="link-button" onClick={() => select(file)}>
                  {file}
                </button>
              </li>
            )}
          />

          <CollapsibleDependentGroup
            title="Indirect"
            items={indirectItems}
            onSelectFile={onSelectFile}
            renderItem={(item, select) => (
              <li key={item.file} className="dependent-item">
                <button type="button" className="link-button" onClick={() => select(item.file)}>
                  {item.file}
                </button>
                <Badge variant="neutral">depth {item.depth}</Badge>
              </li>
            )}
          />

          <div className="explain-actions">
            <Button variant="primary" loading={explaining} onClick={onExplain}>
              {explaining ? 'Asking AI...' : 'Explain impact'}
            </Button>
          </div>

          {explaining && (
            <div className="explain-skeleton" aria-label="Loading impact explanation">
              <Skeleton lines={4} />
            </div>
          )}

          <ErrorMessage message={explainError} onRetry={onExplain} />

          {!explaining && latestAnalysis && <AnalysisCard analysis={latestAnalysis} />}
        </div>
      )}
    </Card>
  );
}

export default ImpactPanel;
