import path from 'node:path';
import { parse } from '@babel/parser';
import traverseModule from '@babel/traverse';

// @babel/traverse is published as CommonJS; in Node ES modules its function sits on .default.
const traverse = traverseModule.default ?? traverseModule;

/**
 * Select Babel parser plugins based on file extension so plain .ts files
 * do not misread angle-bracket casts (<T>val) or generic arrows as JSX.
 */
function getPluginsForFile(filePath) {
  const ext = path.posix.extname(filePath.toLowerCase());

  if (ext === '.ts' || ext === '.mts' || ext === '.cts') {
    return ['typescript'];
  }
  if (ext === '.tsx') {
    return ['typescript', 'jsx'];
  }
  return ['jsx'];
}

/**
 * Extract unique module specifiers imported or re-exported by a JS/TS/JSX/TSX source string.
 * Pure function with no file system access.
 *
 * @param {string} sourceCode - Raw file contents to parse.
 * @param {string} [filePath] - Optional file path used only for parser metadata.
 * @returns {{ imports: string[], error: string | null }}
 */
export function extractImports(sourceCode, filePath = '') {
  if (typeof sourceCode !== 'string') {
    return { imports: [], error: 'Source code must be a string' };
  }

  let ast;
  try {
    ast = parse(sourceCode, {
      // 'unambiguous' lets Babel auto-detect ESM vs CommonJS scripts.
      sourceType: 'unambiguous',
      plugins: getPluginsForFile(filePath),
      sourceFilename: filePath || undefined,
    });
  } catch (err) {
    return {
      imports: [],
      error: err instanceof Error ? err.message : 'Failed to parse source code',
    };
  }

  // A Set preserves insertion order, giving us first-seen order with automatic de-duplication.
  const seen = new Set();

  function addSpecifier(value) {
    if (typeof value === 'string' && value.length > 0) {
      seen.add(value);
    }
  }

  traverse(ast, {
    // Handles `import x from './a'` and side-effect `import './a'`.
    ImportDeclaration(path) {
      addSpecifier(path.node.source?.value);
    },

    // Handles `export { x } from './a'`; ignores local exports like `export const x = 1`.
    ExportNamedDeclaration(path) {
      if (path.node.source) {
        addSpecifier(path.node.source.value);
      }
    },

    // Handles `export * from './a'`.
    ExportAllDeclaration(path) {
      addSpecifier(path.node.source?.value);
    },

    // Handles both CommonJS `require('./a')` and dynamic `import('./a')`.
    CallExpression(path) {
      const { callee, arguments: args } = path.node;
      if (!args || args.length === 0) {
        return;
      }

      const firstArg = args[0];
      // Only collect plain string literals; ignore variables, template expressions, etc.
      if (firstArg.type !== 'StringLiteral') {
        return;
      }

      const isRequireCall = callee.type === 'Identifier' && callee.name === 'require';
      // Babel represents dynamic `import(...)` as a CallExpression whose callee has type 'Import'.
      const isDynamicImport = callee.type === 'Import';

      if (isRequireCall || isDynamicImport) {
        addSpecifier(firstArg.value);
      }
    },
  });

  return {
    imports: Array.from(seen),
    error: null,
  };
}
