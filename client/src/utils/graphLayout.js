const X_SPACING = 220;
const Y_SPACING = 110;

/**
 * Extract the filename from a relative POSIX path (e.g. "utils/helper.js" -> "helper.js").
 */
export function getFileBaseName(filePath) {
  const parts = filePath.split('/');
  return parts[parts.length - 1] || filePath;
}

/**
 * Extract the folder path from a relative POSIX path (e.g. "src/utils/helper.js" -> "src/utils").
 */
export function getFolderPath(filePath) {
  const lastSlash = filePath.lastIndexOf('/');
  if (lastSlash === -1) {
    return '';
  }
  return filePath.slice(0, lastSlash);
}

/**
 * Compute a simple layered (x, y) layout for dependency graph nodes.
 * Layer 0 holds entry files (nothing imports them, or cycle roots), and each
 * imported dependency is placed in a deeper layer, safe against cycles.
 */
export function computeLayeredLayout(nodes, edges) {
  if (!nodes || nodes.length === 0) {
    return new Map();
  }

  const inDegree = new Map();
  const outgoing = new Map();

  for (const node of nodes) {
    inDegree.set(node.id, 0);
    outgoing.set(node.id, []);
  }

  for (const edge of edges) {
    if (outgoing.has(edge.from) && inDegree.has(edge.to)) {
      outgoing.get(edge.from).push(edge.to);
      inDegree.set(edge.to, inDegree.get(edge.to) + 1);
    }
  }

  // Seed BFS with root files (inDegree === 0); fall back to first node if every node is in a cycle.
  const roots = nodes.filter((n) => inDegree.get(n.id) === 0).map((n) => n.id);
  const queue = (roots.length > 0 ? roots : [nodes[0].id]).map((id) => ({ id, layer: 0 }));
  const layerById = new Map();

  for (const item of queue) {
    layerById.set(item.id, 0);
  }

  let head = 0;
  while (head < queue.length) {
    const { id, layer } = queue[head++];
    for (const nextId of outgoing.get(id) || []) {
      if (!layerById.has(nextId)) {
        layerById.set(nextId, layer + 1);
        queue.push({ id: nextId, layer: layer + 1 });
      }
    }
  }

  // Ensure disconnected components or remaining cycle nodes also get a layer.
  for (const node of nodes) {
    if (!layerById.has(node.id)) {
      layerById.set(node.id, 0);
    }
  }

  const layers = new Map();
  for (const node of nodes) {
    const layer = layerById.get(node.id);
    if (!layers.has(layer)) {
      layers.set(layer, []);
    }
    layers.get(layer).push(node.id);
  }

  const positions = new Map();
  for (const [layer, ids] of layers.entries()) {
    ids.forEach((id, index) => {
      positions.set(id, {
        x: index * X_SPACING,
        y: layer * Y_SPACING,
      });
    });
  }

  return positions;
}
