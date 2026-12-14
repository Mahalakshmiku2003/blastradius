import { extractImports } from './parser.service.js';
import { resolveImport } from './resolver.service.js';

// Risk level thresholds expressed as the fraction of total project files affected.
const RISK_MEDIUM_THRESHOLD = 0.1; // 10% or more is at least "medium" risk.
const RISK_HIGH_THRESHOLD = 0.3; // Strictly above 30% is "high" risk.

/**
 * Build a dependency graph from an in-memory list of project files.
 * Pure function with no file system access.
 *
 * @param {Array<{ path: string, content: string }>} files
 * @returns {{
 *   nodes: Array<{ id: string }>,
 *   edges: Array<{ from: string, to: string }>,
 *   externals: Array<{ file: string, packages: string[] }>,
 *   unresolved: Array<{ file: string, specifier: string }>,
 *   skipped: Array<{ file: string, reason: string }>
 * }}
 */
export function buildGraph(files) {
  const fileSet = new Set(files.map((file) => file.path));
  const nodes = files.map((file) => ({ id: file.path }));

  const edges = [];
  const edgeKeys = new Set();
  const externals = [];
  const unresolved = [];
  const skipped = [];

  for (const file of files) {
    const { imports, error } = extractImports(file.content, file.path);

    if (error) {
      skipped.push({ file: file.path, reason: error });
      continue;
    }

    const externalPackages = new Set();

    for (const specifier of imports) {
      const resolved = resolveImport(specifier, file.path, fileSet);

      if (resolved.type === 'internal') {
        // Ignore self-imports and duplicate edges.
        if (resolved.path === file.path) {
          continue;
        }

        const key = `${file.path}->${resolved.path}`;
        if (!edgeKeys.has(key)) {
          edgeKeys.add(key);
          edges.push({ from: file.path, to: resolved.path });
        }
      } else if (resolved.type === 'external') {
        externalPackages.add(resolved.name);
      } else {
        unresolved.push({ file: file.path, specifier });
      }
    }

    if (externalPackages.size > 0) {
      externals.push({
        file: file.path,
        packages: Array.from(externalPackages),
      });
    }
  }

  return {
    nodes,
    edges,
    externals,
    unresolved,
    skipped,
  };
}

/**
 * Build a reverse adjacency Map where each key is a file path and its value
 * is an array of files that directly import it.
 *
 * @param {Array<{ from: string, to: string }>} edges
 * @returns {Map<string, string[]>}
 */
export function getReverseAdjacency(edges) {
  const reverseMap = new Map();

  for (const { from, to } of edges) {
    if (!reverseMap.has(to)) {
      reverseMap.set(to, []);
    }

    const dependents = reverseMap.get(to);
    if (!dependents.includes(from)) {
      dependents.push(from);
    }
  }

  return reverseMap;
}

/**
 * Compute all files that directly or transitively depend on `targetFile` using BFS
 * over the reverse adjacency map.
 *
 * @param {Array<{ from: string, to: string }>} edges
 * @param {string} targetFile
 * @returns {{ direct: string[], transitive: Array<{ file: string, depth: number }> }}
 */
export function getBlastRadius(edges, targetFile) {
  const reverseMap = getReverseAdjacency(edges);
  const visited = new Set([targetFile]);
  const queue = [{ file: targetFile, depth: 0 }];

  const direct = [];
  const transitive = [];

  let head = 0;
  while (head < queue.length) {
    const { file, depth } = queue[head++];
    const dependents = reverseMap.get(file) || [];

    for (const dependent of dependents) {
      if (visited.has(dependent)) {
        continue;
      }

      // Mark visited before enqueuing so cycles and diamond paths are only processed once.
      visited.add(dependent);
      const nextDepth = depth + 1;

      if (nextDepth === 1) {
        direct.push(dependent);
      } else {
        transitive.push({ file: dependent, depth: nextDepth });
      }

      queue.push({ file: dependent, depth: nextDepth });
    }
  }

  return { direct, transitive };
}

/**
 * Classify blast radius risk based on the share of total project files affected.
 *
 * @param {number} affectedCount
 * @param {number} totalFiles
 * @returns {'low' | 'medium' | 'high'}
 */
export function calculateRisk(affectedCount, totalFiles) {
  if (totalFiles <= 0 || affectedCount <= 0) {
    return 'low';
  }

  const ratio = affectedCount / totalFiles;

  if (ratio > RISK_HIGH_THRESHOLD) {
    return 'high';
  }
  if (ratio >= RISK_MEDIUM_THRESHOLD) {
    return 'medium';
  }
  return 'low';
}

/**
 * Rotate a cycle array so the lexicographically smallest path comes first.
 * This lets us deduplicate identical cycles regardless of which node DFS started on.
 */
function canonicalizeCycle(cycle) {
  let minIndex = 0;
  for (let i = 1; i < cycle.length; i++) {
    if (cycle[i] < cycle[minIndex]) {
      minIndex = i;
    }
  }
  return [...cycle.slice(minIndex), ...cycle.slice(0, minIndex)];
}

/**
 * Detect all dependency cycles in a directed edge list using DFS.
 *
 * @param {Array<{ from: string, to: string }>} edges
 * @returns {string[][]}
 */
export function findCycles(edges) {
  // Build forward adjacency list: file -> files it imports.
  const adjacency = new Map();
  for (const { from, to } of edges) {
    if (!adjacency.has(from)) {
      adjacency.set(from, []);
    }
    adjacency.get(from).push(to);
  }

  const visited = new Set(); // Nodes whose entire reachable subgraph has been explored.
  const onStack = new Set(); // Nodes on the active DFS path (ancestors of the current node).
  const stack = []; // Ordered active DFS path so we can slice out the exact cycle.
  const seenCycles = new Set();
  const cycles = [];

  function dfs(node) {
    visited.add(node);
    onStack.add(node);
    stack.push(node);

    const neighbors = adjacency.get(node) || [];
    for (const neighbor of neighbors) {
      if (onStack.has(neighbor)) {
        // A neighbor still on the active DFS stack means we found a back-edge (a cycle).
        const cycleStart = stack.indexOf(neighbor);
        const canonical = canonicalizeCycle(stack.slice(cycleStart));
        const key = canonical.join('->');

        if (!seenCycles.has(key)) {
          seenCycles.add(key);
          cycles.push(canonical);
        }
      } else if (!visited.has(neighbor)) {
        dfs(neighbor);
      }
    }

    // Remove node from the active path when backtracking, while keeping it in `visited`.
    stack.pop();
    onStack.delete(node);
  }

  for (const node of adjacency.keys()) {
    if (!visited.has(node)) {
      dfs(node);
    }
  }

  return cycles;
}
