import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import { buildGraph, getBlastRadius } from '../../src/services/graph.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_DIR = path.resolve(__dirname, '../fixtures/sample-project');

function readProjectFiles(dir, rootDir = dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...readProjectFiles(fullPath, rootDir));
    } else {
      const relPath = path.relative(rootDir, fullPath).split(path.sep).join('/');
      files.push({
        path: relPath,
        content: fs.readFileSync(fullPath, 'utf8'),
      });
    }
  }

  return files;
}

describe('getBlastRadius against sample-project fixture', () => {
  const graph = buildGraph(readProjectFiles(FIXTURE_DIR));

  it('computes blast radius for d.js (diamond)', () => {
    const result = getBlastRadius(graph.edges, 'd.js');
    const total = result.transitive.map((t) => t.file).sort();

    expect([...result.direct].sort()).toEqual(['b.js', 'c.js']);
    expect(
      [...result.transitive].sort((a, b) => a.file.localeCompare(b.file))
    ).toEqual([
      { file: 'a.js', depth: 2 },
      { file: 'b.js', depth: 1 },
      { file: 'c.js', depth: 1 },
    ]);
    expect(total).toEqual(['a.js', 'b.js', 'c.js']);
  });

  it('computes blast radius for utils/helper.js (folder index.js re-export)', () => {
    const result = getBlastRadius(graph.edges, 'utils/helper.js');
    const total = result.transitive.map((t) => t.file).sort();

    expect(result.direct).toEqual(['utils/index.js']);
    expect(result.transitive).toEqual([
      { file: 'utils/index.js', depth: 1 },
      { file: 'a.js', depth: 2 },
    ]);
    expect(total).toEqual(['a.js', 'utils/index.js']);
  });

  it('computes blast radius for x.js (circular dependency) without looping or including x.js', () => {
    const result = getBlastRadius(graph.edges, 'x.js');

    expect(result).toEqual({
      direct: ['y.js'],
      transitive: [{ file: 'y.js', depth: 1 }],
    });
  });

  it('returns empty blast radius for isolated.js and a.js', () => {
    expect(getBlastRadius(graph.edges, 'isolated.js')).toEqual({
      direct: [],
      transitive: [],
    });
    expect(getBlastRadius(graph.edges, 'a.js')).toEqual({
      direct: [],
      transitive: [],
    });
  });

  it('returns empty blast radius for a target file that does not exist', () => {
    expect(getBlastRadius(graph.edges, 'does-not-exist.js')).toEqual({
      direct: [],
      transitive: [],
    });
  });
});
