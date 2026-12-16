import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useScans } from '../hooks/useScans';
import {
  extractDroppedFiles,
  filterSelectedFiles,
  formatBytes,
  MAX_UPLOAD_FILES,
} from '../utils/fileFilter';
import { Button, Card, ErrorMessage, useToast } from '../components/ui';
import ScanList from '../components/ScanList';

const PREVIEW_FILE_LIMIT = 5;

function UploadPage() {
  const navigate = useNavigate();
  const folderInputRef = useRef(null);
  const { showToast } = useToast();

  useEffect(() => {
    document.title = 'BlastRadius — Dependency Graph & Blast Radius Analyzer';
  }, []);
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
    refresh,
  } = useScans();

  const [name, setName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [submittedWithoutFiles, setSubmittedWithoutFiles] = useState(false);
  const [selection, setSelection] = useState({
    hasPicked: false,
    rawCount: 0,
    validFiles: [],
    paths: [],
    totalBytes: 0,
    folderName: '',
  });

  function applyFiles(fileList) {
    setUploadError('');
    setSubmittedWithoutFiles(false);
    const result = filterSelectedFiles(fileList);
    setSelection({
      hasPicked: true,
      rawCount: result.rawCount,
      validFiles: result.validFiles,
      paths: result.paths,
      totalBytes: result.totalBytes,
      folderName: result.folderName,
    });

    if (!name.trim() && result.folderName) {
      setName(result.folderName);
    }
  }

  function handleFolderChange(event) {
    applyFiles(event.target.files);
  }

  function handleDropZoneClick() {
    if (!uploading) {
      folderInputRef.current?.click();
    }
  }

  function handleDropZoneKeyDown(event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleDropZoneClick();
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!isDragging) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsDragging(false);
    }
  }

  async function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (uploading) {
      return;
    }

    const droppedFiles = await extractDroppedFiles(event.dataTransfer);
    applyFiles(droppedFiles);
  }

  const fileCount = selection.validFiles.length;
  const noneSelected =
    (selection.hasPicked && selection.rawCount === 0) ||
    (submittedWithoutFiles && !selection.hasPicked);
  const onlyUnsupported = selection.hasPicked && selection.rawCount > 0 && fileCount === 0;
  const tooManyFiles = fileCount > MAX_UPLOAD_FILES;
  const canSubmit = !uploading && name.trim().length > 0 && fileCount > 0 && !tooManyFiles;
  const previewPaths = selection.paths.slice(0, PREVIEW_FILE_LIMIT);
  const remainingCount = Math.max(0, selection.paths.length - PREVIEW_FILE_LIMIT);

  async function handleSubmit(event) {
    event.preventDefault();
    if (!selection.hasPicked || selection.rawCount === 0) {
      setSubmittedWithoutFiles(true);
      return;
    }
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

  async function handleDeleteScan(scanId) {
    await deleteScan(scanId);
    showToast({ type: 'success', message: 'Scan deleted' });
  }

  return (
    <div className="page-stack">
      <Card className="hero-card">
        <div className="hero-section">
          <h1 className="hero-title">See what breaks before you change a file</h1>
          <p className="hero-subtitle">
            Map your JS/TS dependency graph, spot circular imports, and measure every file&apos;s
            blast radius in seconds.
          </p>
          <div className="hero-actions">
            <Button
              variant="primary"
              onClick={handleDemoClick}
              loading={creatingDemo}
              disabled={uploading}
            >
              {creatingDemo ? 'Preparing demo project...' : 'Try the demo project'}
            </Button>
          </div>
          <ErrorMessage message={demoError} onRetry={handleDemoClick} />
        </div>

        <div className="hero-divider" role="separator">
          <span>or upload your own project</span>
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
              ref={folderInputRef}
              id="folder-picker"
              type="file"
              webkitdirectory=""
              multiple
              onChange={handleFolderChange}
              className="sr-only"
              tabIndex={-1}
            />
            <div
              role="button"
              tabIndex={0}
              className={`drop-zone ${isDragging ? 'drop-zone-active' : ''}`}
              onClick={handleDropZoneClick}
              onKeyDown={handleDropZoneKeyDown}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              aria-label="Drop a JS/TS project folder here, or press Enter to browse"
            >
              <p className="drop-zone-title">
                {isDragging
                  ? 'Drop folder to scan'
                  : 'Drag & drop a project folder here, or click to browse'}
              </p>
              <p className="drop-zone-hint">
                Supports .js, .jsx, .ts, .tsx, .mjs, .cjs (ignores node_modules, dist, build, .git)
              </p>
            </div>
          </div>

          {fileCount > 0 && (
            <div className="file-preview">
              <div className="file-preview-summary">
                <strong>{selection.folderName || name || 'Selected folder'}</strong> · {fileCount}{' '}
                supported file{fileCount === 1 ? '' : 's'} · {formatBytes(selection.totalBytes)}
              </div>
              <ul className="file-preview-list">
                {previewPaths.map((filePath) => (
                  <li key={filePath}>
                    <code className="mono-path">{filePath}</code>
                  </li>
                ))}
              </ul>
              {remainingCount > 0 && (
                <p className="file-preview-more">and {remainingCount} more file(s)</p>
              )}
            </div>
          )}

          {noneSelected && (
            <ErrorMessage message="No files selected. Choose or drop a project folder to continue." />
          )}

          {onlyUnsupported && (
            <ErrorMessage message="No supported JS/TS files found in that folder (.js, .jsx, .ts, .tsx, .mjs, .cjs)." />
          )}

          {tooManyFiles && (
            <ErrorMessage
              message={`Too many supported files selected (${fileCount}). Maximum allowed is ${MAX_UPLOAD_FILES}.`}
            />
          )}

          <ErrorMessage message={uploadError} />

          <div className="form-actions">
            <Button type="submit" variant="primary" loading={uploading} disabled={!canSubmit}>
              {uploading ? 'Parsing imports...' : 'Analyze Project'}
            </Button>
          </div>
        </form>
      </Card>

      <ScanList
        scans={scans}
        loading={loading}
        error={error}
        onDelete={handleDeleteScan}
        onRetry={refresh}
      />
    </div>
  );
}

export default UploadPage;
