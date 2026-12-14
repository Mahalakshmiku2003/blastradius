import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect } from 'vitest';
import {
  buildGraph,
  calculateRisk,
  findCycles,
  getBlastRadius,
  getReverseAdjacency,
} from '../../src/services/graph.service.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_DIR = path.resolve(__dirname, '../fixtures/sample-project');

/**
 * Recursively read all files in `dir`, returning { path, content } with
 * forward-slash paths relative to `rootDir`.
 */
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

describe('graph.service', () => {
  const fixtureFiles = readProjectFiles(FIXTURE_DIR);
  const graph = buildGraph(fixtureFiles);

  it('includes every fixture file as a node, including broken.js', () => {
    const nodeIds = graph.nodes.map((n) => n.id).sort();

    expect(nodeIds).toEqual([
      'a.js',
      'b.js',
      'broken.js',
      'c.js',
      'd.js',
      'isolated.js',
      'utils/helper.js',
      'utils/index.js',
      'x.js',
      'y.js',
    ]);
  });

  it('builds the expected internal edges for sample-project', () => {
    const sortedEdges = [...graph.edges].sort((a, b) =>
      `${a.from}->${a.to}`.localeCompare(`${b.from}->${b.to}`)
    );

    expect(sortedEdges).toEqual([
      { from: 'a.js', to: 'b.js' },
      { from: 'a.js', to: 'c.js' },
      { from: 'a.js', to: 'utils/index.js' },
      { from: 'b.js', to: 'd.js' },
      { from: 'c.js', to: 'd.js' },
      { from: 'utils/index.js', to: 'utils/helper.js' },
      { from: 'x.js', to: 'y.js' },
      { from: 'y.js', to: 'x.js' },
    ]);
  });

  it('records external packages per file', () => {
    expect(graph.externals).toEqual([
      { file: 'b.js', packages: ['express'] },
    ]);
  });

  it('records syntax-error files in skipped with a reason', () => {
    expect(graph.skipped).toHaveLength(1);
    expect(graph.skipped[0].file).toBe('broken.js');
    expect(typeof graph.skipped[0].reason).toBe('string');
    expect(graph.skipped[0].reason.length).toBeGreaterThan(0);
  });

  it('reports no unresolved imports in sample-project', () => {
    expect(graph.unresolved).toEqual([]);
  });

  it('builds the reverse adjacency map matching fixtures/README.md', () => {
    const reverse = getReverseAdjacency(graph.edges);

    expect(reverse.get('a.js')).toBeUndefined();
    expect(reverse.get('b.js')).toEqual(['a.js']);
    expect(reverse.get('c.js')).toEqual(['a.js']);
    expect(reverse.get('d.js')?.sort()).toEqual(['b.js', 'c.js']);
    expect(reverse.get('utils/index.js')).toEqual(['a.js']);
    expect(reverse.get('utils/helper.js')).toEqual(['utils/index.js']);
    expect(reverse.get('x.js')).toEqual(['y.js']);
    expect(reverse.get('y.js')).toEqual(['x.js']);
  });

  it('ignores self-imports and deduplicates repeated edges', () => {
    const result = buildGraph([
      {
        path: 'self.js',
        content: `
          import './self';
          import './other';
          const other2 = require('./other.js');
        `,
      },
      {
        path: 'other.js',
        content: `export const x = 1;`,
      },
    ]);

    expect(result.edges).toEqual([{ from: 'self.js', to: 'other.js' }]);
  });

  describe('getBlastRadius', () => {
    it('computes direct and transitive dependents for diamond leaf d.js', () => {
      const result = getBlastRadius(graph.edges, 'd.js');

      expect([...result.direct].sort()).toEqual(['b.js', 'c.js']);
      expect(
        [...result.transitive].sort((a, b) => a.file.localeCompare(b.file))
      ).toEqual([
        { file: 'a.js', depth: 2 },
        { file: 'b.js', depth: 1 },
        { file: 'c.js', depth: 1 },
      ]);
    });

    it('computes direct and transitive dependents for utils/helper.js', () => {
      const result = getBlastRadius(graph.edges, 'utils/helper.js');

      expect(result.direct).toEqual(['utils/index.js']);
      expect(result.transitive).toEqual([
        { file: 'utils/index.js', depth: 1 },
        { file: 'a.js', depth: 2 },
      ]);
    });

    it('handles circular dependencies without infinite loops or including the target', () => {
      const result = getBlastRadius(graph.edges, 'x.js');

      expect(result).toEqual({
        direct: ['y.js'],
        transitive: [{ file: 'y.js', depth: 1 }],
      });
    });

    it('returns empty direct and transitive lists for isolated, entry, and non-existent files', () => {
      expect(getBlastRadius(graph.edges, 'isolated.js')).toEqual({
        direct: [],
        transitive: [],
      });
      expect(getBlastRadius(graph.edges, 'a.js')).toEqual({
        direct: [],
        transitive: [],
      });
      expect(getBlastRadius(graph.edges, 'does-not-exist.js')).toEqual({
        direct: [],
        transitive: [],
      });
    });
  });

  describe('calculateRisk', () => {
    it('handles totalFiles = 0 without dividing by zero', () => {
      expect(calculateRisk(0, 0)).toBe('low');
      expect(calculateRisk(3, 0)).toBe('low');
    });

    it('returns "low" when affected files are under 10%', () => {
      expect(calculateRisk(0, 10)).toBe('low');
      expect(calculateRisk(1, 11)).toBe('low'); // ~9.09%
    });

    it('returns "medium" at exactly 10% and up to exactly 30%', () => {
      expect(calculateRisk(1, 10)).toBe('medium'); // exactly 10%
      expect(calculateRisk(2, 10)).toBe('medium'); // 20%
      expect(calculateRisk(3, 10)).toBe('medium'); // exactly 30%
    });

    it('returns "high" above 30%', () => {
      expect(calculateRisk(4, 10)).toBe('high'); // 40%
      expect(calculateRisk(31, 100)).toBe('high'); // 31%
    });
  });

  describe('findCycles', () => {
    it('detects the circular pair in sample-project without duplicates', () => {
      expect(findCycles(graph.edges)).toEqual([['x.js', 'y.js']]);
    });

    it('returns an empty array for a graph with no cycles', () => {
      const acyclicEdges = [
        { from: 'a.js', to: 'b.js' },
        { from: 'a.js', to: 'c.js' },
        { from: 'b.js', to: 'd.js' },
        { from: 'c.js', to: 'd.js' },
      ];

      expect(findCycles(acyclicEdges)).toEqual([]);
    });

    it('detects multi-node cycles and avoids returning the same cycle twice', () => {
      const cyclicEdges = [
        { from: 'a.js', to: 'b.js' },
        { from: 'b.js', to: 'c.js' },
        { from: 'c.js', to: 'a.js' },
      ];

      expect(findCycles(cyclicEdges)).toEqual([['a.js', 'b.js', 'c.js']]);
    });
  });
});
