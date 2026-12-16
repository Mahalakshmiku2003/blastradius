import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { useScans } from '../hooks/useScans';
import { filterSelectedFiles, formatBytes, MAX_UPLOAD_FILES } from '../utils/fileFilter';
import ErrorBanner from '../components/ErrorBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import ScanList from '../components/ScanList';

function UploadPage() {
  const navigate = useNavigate();
  const {
    scans,
    loading,
    error,
    uploading,
    uploadError,
    setUploadError,
    creatingDemo,
    demoError,
    createScan,
    createDemoScan,
    deleteScan,
  } = useScans();

  const [healthStatus, setHealthStatus] = useState('loading');
  const [healthError, setHealthError] = useState('');
  const [name, setName] = useState('');
  const [selection, setSelection] = useState({
    hasPicked: false,
    validFiles: [],
    paths: [],
    totalBytes: 0,
  });

  useEffect(() => {
    let isMounted = true;
    apiClient
      .get('/health')
      .then(() => {
        if (isMounted) setHealthStatus('connected');
      })
      .catch((err) => {
        if (isMounted) {
          setHealthStatus('error');
          setHealthError(err.message);
        }
      });
    return () => {
      isMounted = false;
    };
  }, []);

  function handleFolderChange(event) {
    setUploadError('');
    const result = filterSelectedFiles(event.target.files);
    setSelection({
      hasPicked: true,
      validFiles: result.validFiles,
      paths: result.paths,
      totalBytes: result.totalBytes,
    });

    if (!name.trim() && result.folderName) {
      setName(result.folderName);
    }
  }

  const fileCount = selection.validFiles.length;
  const tooManyFiles = fileCount > MAX_UPLOAD_FILES;
  const noValidFiles = selection.hasPicked && fileCount === 0;
  const canSubmit = !uploading && name.trim().length > 0 && fileCount > 0 && !tooManyFiles;

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    const created = await createScan({
      name,
      files: selection.validFiles,
      paths: selection.paths,
    });

    if (created?._id) {
      navigate(`/scans/${created._id}`);
    }
  }

  async function handleDemoClick() {
    if (creatingDemo || uploading) {
      return;
    }

    const demoScan = await createDemoScan();
    if (demoScan?._id) {
      navigate(`/scans/${demoScan._id}`);
    }
  }

  return (
    <div className="page-stack">
      <section className="card">
        <h1>Upload Project</h1>
        <p className="subtitle">
          Select a JS/TS project folder to map its dependency graph and inspect blast radius.
        </p>

        <div className={`status-banner status-${healthStatus}`}>
          {healthStatus === 'loading' && 'Checking backend connection...'}
          {healthStatus === 'connected' && 'Backend connected'}
          {healthStatus === 'error' && `Backend connection error: ${healthError}`}
        </div>

        <div className="demo-banner">
          <div className="demo-banner-copy">
            <strong>New here?</strong>
            <p className="demo-description">
              Explore a pre-built 12-file Express-style sample project with a diamond dependency,
              circular import, and re-export—no folder upload needed.
            </p>
          </div>
          <div className="demo-banner-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleDemoClick}
              disabled={creatingDemo || uploading}
            >
              {creatingDemo ? 'Loading Demo...' : 'Try the demo project'}
            </button>
            {creatingDemo && <LoadingSpinner label="Preparing demo project..." />}
          </div>
          <ErrorBanner message={demoError} />
        </div>

        <form className="upload-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="scan-name">Scan Name</label>
            <input
              id="scan-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. my-react-app"
              maxLength={100}
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="folder-picker">Project Folder</label>
            <input
              id="folder-picker"
              type="file"
              webkitdirectory=""
              multiple
              onChange={handleFolderChange}
            />
          </div>

          {selection.hasPicked && (
            <div className="file-preview">
              <strong>{fileCount}</strong> valid JS/TS file{fileCount === 1 ? '' : 's'} selected (
              {formatBytes(selection.totalBytes)})
            </div>
          )}

          {noValidFiles && (
            <ErrorBanner message="No valid JS/TS files found (.js, .jsx, .ts, .tsx, .mjs, .cjs)." />
          )}

          {tooManyFiles && (
            <ErrorBanner
              message={`Too many files selected (${fileCount}). Maximum allowed is ${MAX_UPLOAD_FILES}.`}
            />
          )}

          <ErrorBanner message={uploadError} />

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
              {uploading ? 'Analyzing...' : 'Analyze Project'}
            </button>
            {uploading && <LoadingSpinner label="Uploading and building dependency graph..." />}
          </div>
        </form>
      </section>

      <ScanList scans={scans} loading={loading} error={error} onDelete={deleteScan} />
    </div>
  );
}

export default UploadPage;
