import { Link } from 'react-router-dom';
import { Button, Card, EmptyState, ErrorMessage, Skeleton } from './ui';

function ScanList({ scans, loading, error, onDelete, onRetry }) {
  function handleDelete(scan) {
    const confirmed = window.confirm(`Delete scan "${scan.name}"? This cannot be undone.`);
    if (confirmed) {
      onDelete(scan.id);
    }
  }

  return (
    <Card>
      <h2>Previous Scans</h2>

      {loading && <Skeleton lines={3} />}
      {!loading && <ErrorMessage message={error} onRetry={onRetry} />}

      {!loading && !error && scans.length === 0 && (
        <EmptyState
          title="No scans yet"
          description="Try the demo project or upload a JS/TS folder above to get started."
        />
      )}

      {!loading && scans.length > 0 && (
        <ul className="scan-list">
          {scans.map((scan) => (
            <li key={scan.id} className="scan-item">
              <div className="scan-info">
                <span className="scan-name">{scan.name}</span>
                <span className="scan-meta">
                  {new Date(scan.createdAt).toLocaleString()} · {scan.stats?.fileCount ?? 0} files ·{' '}
                  {scan.stats?.edgeCount ?? 0} edges
                </span>
              </div>
              <div className="scan-actions">
                <Link to={`/scans/${scan.id}`} className="btn btn-secondary">
                  Open
                </Link>
                <Button variant="danger" onClick={() => handleDelete(scan)}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default ScanList;
