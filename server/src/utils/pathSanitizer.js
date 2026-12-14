import path from 'node:path';
import { AppError } from './AppError.js';

const ALLOWED_EXTENSIONS = new Set(['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs']);
const IGNORED_DIRECTORIES = new Set(['node_modules', '.git', 'dist', 'build', 'coverage']);

/**
 * Normalize a relative file path to forward slashes and strip leading "./" or "/".
 * Throws a 400 AppError if the path contains any ".." traversal segment.
 *
 * @param {string} rawPath
 * @returns {string}
 */
export function normalizeRelativePath(rawPath) {
  if (typeof rawPath !== 'string' || rawPath.trim().length === 0) {
    throw new AppError('Each uploaded file must have a non-empty relative path', 400);
  }

  let normalized = rawPath.trim().replace(/\\/g, '/');

  // Strip repeated leading "./" or "/" prefixes.
  while (normalized.startsWith('./') || normalized.startsWith('/')) {
    normalized = normalized.startsWith('./') ? normalized.slice(2) : normalized.slice(1);
  }

  const segments = normalized.split('/').filter(Boolean);
  if (segments.length === 0 || segments.includes('..')) {
    throw new AppError(`Invalid file path: "${rawPath}"`, 400);
  }

  return segments.join('/');
}

/**
 * Normalize, validate, and filter uploaded files to supported JS/TS extensions,
 * excluding build/dependency directories.
 *
 * @param {Array<{ path: string, content: string }>} rawFiles
 * @returns {Array<{ path: string, content: string }>}
 */
export function sanitizeAndFilterFiles(rawFiles) {
  const validFiles = [];
  const seenPaths = new Set();

  for (const file of rawFiles) {
    const cleanPath = normalizeRelativePath(file.path);
    const segments = cleanPath.split('/');

    // Skip files inside ignored directories like node_modules or dist.
    if (segments.some((segment) => IGNORED_DIRECTORIES.has(segment))) {
      continue;
    }

    const ext = path.posix.extname(cleanPath.toLowerCase());
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      continue;
    }

    if (!seenPaths.has(cleanPath)) {
      seenPaths.add(cleanPath);
      validFiles.push({
        path: cleanPath,
        content: file.content,
      });
    }
  }

  if (validFiles.length === 0) {
    throw new AppError(
      'No valid JS/TS files found (.js, .jsx, .ts, .tsx, .mjs, .cjs)',
      400
    );
  }

  return validFiles;
}
