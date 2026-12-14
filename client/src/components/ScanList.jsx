import { Link } from 'react-router-dom';
import LoadingSpinner from './LoadingSpinner';
import ErrorBanner from './ErrorBanner';

function ScanList({ scans, loading, error, onDelete }) {
  function handleDelete(scan) {
    const confirmed = window.confirm(`Delete scan "${scan.name}"? This cannot be undone.`);
    if (confirmed) {
      onDelete(scan.id);
    }
  }

  return (
    <section className="card">
      <h2>Previous Scans</h2>

      {loading && <LoadingSpinner label="Loading scans..." />}
      {!loading && <ErrorBanner message={error} />}

      {!loading && !error && scans.length === 0 && (
        <p className="empty-state">No scans yet. Upload a JS/TS folder above to get started.</p>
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
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={() => handleDelete(scan)}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default ScanList;
