import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, EmptyState, ErrorMessage, Skeleton } from './ui';

function formatRelativeTime(dateInput) {
  const date = new Date(dateInput);
  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);

  if (Number.isNaN(diffSeconds)) {
    return '';
  }
  if (diffSeconds < 60) {
    return 'just now';
  }
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) {
    return `${diffDays}d ago`;
  }
  return date.toLocaleDateString();
}

function ScanList({ scans, loading, error, onDelete, onRetry }) {
  const [confirmingId, setConfirmingId] = useState(null);

  function handleConfirmDelete(id) {
    setConfirmingId(null);
    onDelete(id);
  }

  return (
    <Card>
      <h2>Previous Scans</h2>

      {loading && (
        <div className="scan-grid" aria-busy="true" aria-label="Loading scans">
          {[0, 1, 2].map((idx) => (
            <div key={idx} className="scan-card">
              <Skeleton lines={3} />
            </div>
          ))}
        </div>
      )}

      {!loading && <ErrorMessage message={error} onRetry={onRetry} />}

      {!loading && !error && scans.length === 0 && (
        <EmptyState
          title="No scans yet"
          description="Try the demo project or drop a JS/TS folder above to map your first dependency graph."
        />
      )}

      {!loading && scans.length > 0 && (
        <div className="scan-grid">
          {scans.map((scan) => {
            const cycleCount = scan.stats?.cycleCount ?? 0;
            const isConfirming = confirmingId === scan.id;

            return (
              <article key={scan.id} className="scan-card">
                <div className="scan-card-header">
                  <h3 className="scan-name">{scan.name}</h3>
                  {cycleCount > 0 && (
                    <Badge variant="high">
                      {cycleCount} {cycleCount === 1 ? 'cycle' : 'cycles'}
                    </Badge>
                  )}
                </div>

                <p className="scan-meta" title={new Date(scan.createdAt).toLocaleString()}>
                  {formatRelativeTime(scan.createdAt)} · {scan.stats?.fileCount ?? 0} files ·{' '}
                  {scan.stats?.edgeCount ?? 0} edges
                </p>

                <div className="scan-card-actions">
                  {isConfirming ? (
                    <div className="inline-confirm" role="group" aria-label="Confirm deletion">
                      <span className="inline-confirm-text">Delete?</span>
                      <Button variant="danger" onClick={() => handleConfirmDelete(scan.id)}>
                        Confirm
                      </Button>
                      <Button variant="secondary" onClick={() => setConfirmingId(null)}>
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Link to={`/scans/${scan.id}`} className="btn btn-secondary">
                        Open
                      </Link>
                      <Button variant="danger" onClick={() => setConfirmingId(scan.id)}>
                        Delete
                      </Button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </Card>
  );
}

export default ScanList;
