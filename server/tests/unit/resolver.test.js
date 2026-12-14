import { describe, it, expect } from 'vitest';
import { resolveImport } from '../../src/services/resolver.service.js';

describe('resolveImport', () => {
  const fileSet = new Set([
    'a.js',
    'src/app.js',
    'src/components/Button.jsx',
    'src/utils/index.js',
    'src/utils/format.ts',
    'src/helpers/math.mjs',
  ]);

  it('resolves a relative import with an explicit extension', () => {
    expect(resolveImport('./app.js', 'src/index.js', fileSet)).toEqual({
      type: 'internal',
      path: 'src/app.js',
    });
  });

  it('resolves a relative import without a file extension', () => {
    expect(resolveImport('./app', 'src/index.js', fileSet)).toEqual({
      type: 'internal',
      path: 'src/app.js',
    });

    expect(resolveImport('./components/Button', 'src/app.js', fileSet)).toEqual({
      type: 'internal',
      path: 'src/components/Button.jsx',
    });

    expect(resolveImport('./utils/format', 'src/app.js', fileSet)).toEqual({
      type: 'internal',
      path: 'src/utils/format.ts',
    });
  });

  it('resolves a folder import to index.js', () => {
    expect(resolveImport('./utils', 'src/app.js', fileSet)).toEqual({
      type: 'internal',
      path: 'src/utils/index.js',
    });
  });

  it('resolves "../" parent directory navigation', () => {
    expect(resolveImport('../utils/format', 'src/components/Button.jsx', fileSet)).toEqual({
      type: 'internal',
      path: 'src/utils/format.ts',
    });

    expect(resolveImport('../a', 'src/app.js', fileSet)).toEqual({
      type: 'internal',
      path: 'a.js',
    });
  });

  it('identifies external packages and strips subpath imports', () => {
    expect(resolveImport('express', 'src/app.js', fileSet)).toEqual({
      type: 'external',
      name: 'express',
    });

    expect(resolveImport('lodash/fp', 'src/app.js', fileSet)).toEqual({
      type: 'external',
      name: 'lodash',
    });
  });

  it('identifies scoped external packages and strips subpaths', () => {
    expect(resolveImport('@scope/pkg', 'src/app.js', fileSet)).toEqual({
      type: 'external',
      name: '@scope/pkg',
    });

    expect(resolveImport('@scope/pkg/sub/helper', 'src/app.js', fileSet)).toEqual({
      type: 'external',
      name: '@scope/pkg',
    });
  });

  it('returns unresolved for missing relative files', () => {
    expect(resolveImport('./missing', 'src/app.js', fileSet)).toEqual({
      type: 'unresolved',
      specifier: './missing',
    });
  });

  it('returns unresolved when a relative path escapes the project root', () => {
    expect(resolveImport('../../outside', 'src/app.js', fileSet)).toEqual({
      type: 'unresolved',
      specifier: '../../outside',
    });

    expect(resolveImport('../secret', 'a.js', fileSet)).toEqual({
      type: 'unresolved',
      specifier: '../secret',
    });
  });
});
