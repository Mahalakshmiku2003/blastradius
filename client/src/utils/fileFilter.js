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
 * ignored directories, returning { validFiles, paths, totalBytes, folderName }.
 */
export function filterSelectedFiles(fileList) {
  const files = Array.from(fileList || []);
  const validFiles = [];
  const paths = [];
  let totalBytes = 0;
  let folderName = '';

  for (const file of files) {
    const rawRel = file.webkitRelativePath || file.name;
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

  return { validFiles, paths, totalBytes, folderName };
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
