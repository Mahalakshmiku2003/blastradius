import path from 'node:path';

const posix = path.posix;

const EXTENSIONS = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs'];

/**
 * Extract the package name from an external module specifier.
 * "@scope/pkg/sub" -> "@scope/pkg"
 * "lodash/fp"      -> "lodash"
 */
function getExternalPackageName(specifier) {
  const parts = specifier.split('/');
  if (specifier.startsWith('@') && parts.length >= 2) {
    return `${parts[0]}/${parts[1]}`;
  }
  return parts[0];
}

/**
 * Build candidate file paths in priority order:
 * 1. Exact path
 * 2. Path + extension (.js, .jsx, .ts, .tsx, .mjs, .cjs)
 * 3. Path + /index + extension
 */
function buildCandidates(basePath) {
  const candidates = [basePath];

  for (const ext of EXTENSIONS) {
    candidates.push(`${basePath}${ext}`);
  }

  for (const ext of EXTENSIONS) {
    candidates.push(posix.join(basePath, `index${ext}`));
  }

  return candidates;
}

/**
 * Resolve an import specifier relative to `fromFile` against a Set of project files.
 * Pure function with no file system access.
 *
 * @param {string} specifier - Raw import string (e.g. "./utils", "express").
 * @param {string} fromFile - Importing file path relative to project root (forward slashes).
 * @param {Set<string>} fileSet - Set of all project file paths (relative, forward slashes).
 * @returns {{ type: 'internal', path: string } | { type: 'external', name: string } | { type: 'unresolved', specifier: string }}
 */
export function resolveImport(specifier, fromFile, fileSet) {
  const isRelative =
    specifier.startsWith('./') ||
    specifier.startsWith('../') ||
    specifier === '.' ||
    specifier === '..';

  if (!isRelative) {
    return {
      type: 'external',
      name: getExternalPackageName(specifier),
    };
  }

  const fromDir = posix.dirname(fromFile);
  const normalized = posix.normalize(posix.join(fromDir, specifier));

  // Reject paths that escape the project root directory.
  if (normalized === '..' || normalized.startsWith('../')) {
    return {
      type: 'unresolved',
      specifier,
    };
  }

  const candidates = buildCandidates(normalized);
  for (const candidate of candidates) {
    if (fileSet.has(candidate)) {
      return {
        type: 'internal',
        path: candidate,
      };
    }
  }

  return {
    type: 'unresolved',
    specifier,
  };
}
