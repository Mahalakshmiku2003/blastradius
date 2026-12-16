const ALLOWED_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs']);
const IGNORED_DIRECTORIES = new Set(['node_modules', '.git', 'dist', 'build', 'coverage']);

export const MAX_UPLOAD_FILES = 300;

/**
 * Strip the top-level folder name from a browser webkitRelativePath
 * (e.g. "sample-project/utils/index.js" -> "utils/index.js").
 */
export function stripRootFolder(relativePath, fallbackName) {
  if (!relativePath) {
    return fallbackName;
  }

  const normalized = relativePath.replace(/\\/g, '/');
  const firstSlash = normalized.indexOf('/');
  if (firstSlash === -1) {
    return normalized;
  }
  return normalized.slice(firstSlash + 1);
}

/**
 * Filter a FileList/Array of File objects to supported JS/TS files outside
 * ignored directories, returning { validFiles, paths, totalBytes, folderName, rawCount }.
 */
export function filterSelectedFiles(fileList) {
  const files = Array.from(fileList || []);
  const validFiles = [];
  const paths = [];
  let totalBytes = 0;
  let folderName = '';

  for (const file of files) {
    const rawRel = file._relativePath || file.webkitRelativePath || file.name;
    if (!folderName && rawRel.includes('/')) {
      folderName = rawRel.split('/')[0];
    }

    const relPath = stripRootFolder(rawRel, file.name);
    const segments = relPath.split('/').filter(Boolean);

    if (segments.some((seg) => IGNORED_DIRECTORIES.has(seg))) {
      continue;
    }

    const dotIndex = relPath.lastIndexOf('.');
    const ext = dotIndex === -1 ? '' : relPath.slice(dotIndex).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      continue;
    }

    validFiles.push(file);
    paths.push(relPath);
    totalBytes += file.size;
  }

  return { validFiles, paths, totalBytes, folderName, rawCount: files.length };
}

function readAllDirectoryEntries(dirReader) {
  return new Promise((resolve, reject) => {
    const entries = [];
    function readBatch() {
      dirReader.readEntries((batch) => {
        if (batch.length === 0) {
          resolve(entries);
        } else {
          entries.push(...batch);
          readBatch();
        }
      }, reject);
    }
    readBatch();
  });
}

async function traverseEntry(entry, prefix = '') {
  if (entry.isFile) {
    return new Promise((resolve, reject) => {
      entry.file((file) => {
        const relPath = prefix ? `${prefix}/${file.name}` : file.name;
        Object.defineProperty(file, '_relativePath', {
          value: relPath,
          configurable: true,
        });
        resolve([file]);
      }, reject);
    });
  }

  if (entry.isDirectory) {
    if (IGNORED_DIRECTORIES.has(entry.name)) {
      return [];
    }
    const nextPrefix = prefix ? `${prefix}/${entry.name}` : entry.name;
    const entries = await readAllDirectoryEntries(entry.createReader());
    const nested = await Promise.all(entries.map((child) => traverseEntry(child, nextPrefix)));
    return nested.flat();
  }

  return [];
}

/**
 * Extract File objects with relative paths from a drag-and-drop DataTransfer.
 */
export async function extractDroppedFiles(dataTransfer) {
  const items = Array.from(dataTransfer?.items || []);
  const entries = items
    .map((item) => (typeof item.webkitGetAsEntry === 'function' ? item.webkitGetAsEntry() : null))
    .filter(Boolean);

  if (entries.length > 0) {
    const nested = await Promise.all(entries.map((entry) => traverseEntry(entry)));
    return nested.flat();
  }

  return Array.from(dataTransfer?.files || []);
}

export function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
