import { useMemo } from 'react';
import ReactFlow, { Background, Controls, MarkerType } from 'reactflow';
import 'reactflow/dist/style.css';
import { computeLayeredLayout, getFileBaseName } from '../utils/graphLayout';

function getNodeRole({ id, selectedFile, directSet, transitiveSet, cycleSet }) {
  if (cycleSet.size > 0) {
    return cycleSet.has(id) ? 'cycle' : 'dimmed';
  }
  if (!selectedFile) {
    return 'default';
  }
  if (id === selectedFile) {
    return 'selected';
  }
  if (directSet.has(id)) {
    return 'direct';
  }
  if (transitiveSet.has(id)) {
    return 'transitive';
  }
  return 'dimmed';
}

const NODE_STYLES = {
  default: { background: '#ffffff', border: '1px solid #94a3b8', color: '#0f172a' },
  selected: { background: '#2563eb', border: '2px solid #1d4ed8', color: '#ffffff' },
  direct: { background: '#fef3c7', border: '2px solid #d97706', color: '#92400e' },
  transitive: { background: '#fee2e2', border: '2px solid #dc2626', color: '#991b1b' },
  cycle: { background: '#ede9fe', border: '2px solid #7c3aed', color: '#5b21b6' },
  dimmed: { background: '#f8fafc', border: '1px solid #e2e8f0', color: '#94a3b8', opacity: 0.35 },
};

function GraphView({ nodes, edges, selectedFile, impact, highlightedCycle, onSelectNode }) {
  const positions = useMemo(() => computeLayeredLayout(nodes, edges), [nodes, edges]);

  const directSet = useMemo(
    () => new Set(impact?.blastRadius?.direct || []),
    [impact]
  );

  const transitiveSet = useMemo(
    () =>
      new Set(
        (impact?.blastRadius?.transitive || [])
          .filter((item) => item.depth > 1)
          .map((item) => item.file)
      ),
    [impact]
  );

  const cycleSet = useMemo(() => new Set(highlightedCycle || []), [highlightedCycle]);

  const flowNodes = useMemo(
    () =>
      nodes.map((node) => {
        const role = getNodeRole({
          id: node.id,
          selectedFile,
          directSet,
          transitiveSet,
          cycleSet,
        });
        const pos = positions.get(node.id) || { x: 0, y: 0 };

        return {
          id: node.id,
          position: pos,
          data: {
            label: (
              <span className="graph-node-label" title={node.id}>
                {getFileBaseName(node.id)}
              </span>
            ),
          },
          style: {
            ...NODE_STYLES[role],
            borderRadius: '6px',
            padding: '6px 10px',
            fontSize: '0.85rem',
            fontWeight: 600,
            cursor: 'pointer',
          },
        };
      }),
    [nodes, positions, selectedFile, directSet, transitiveSet, cycleSet]
  );

  const flowEdges = useMemo(
    () =>
      edges.map((edge) => {
        const isCycleEdge = cycleSet.has(edge.from) && cycleSet.has(edge.to);
        return {
          id: `${edge.from}->${edge.to}`,
          source: edge.from,
          target: edge.to,
          animated: isCycleEdge,
          markerEnd: { type: MarkerType.ArrowClosed },
          style: {
            stroke: isCycleEdge ? '#7c3aed' : '#64748b',
            strokeWidth: isCycleEdge ? 2.5 : 1.5,
            opacity: cycleSet.size > 0 && !isCycleEdge ? 0.2 : 1,
          },
        };
      }),
    [edges, cycleSet]
  );

  if (nodes.length === 0) {
    return (
      <div className="card empty-graph">
        <p className="empty-state">This scan contains no files to display.</p>
      </div>
    );
  }

  return (
    <div className="card graph-card">
      <div className="graph-legend">
        <span className="legend-item">
          <span className="legend-swatch swatch-selected" /> Selected
        </span>
        <span className="legend-item">
          <span className="legend-swatch swatch-direct" /> Direct dependent
        </span>
        <span className="legend-item">
          <span className="legend-swatch swatch-transitive" /> Transitive dependent
        </span>
        <span className="legend-item">
          <span className="legend-swatch swatch-cycle" /> Cycle
        </span>
      </div>

      <div className="graph-canvas">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          onNodeClick={(_event, node) => onSelectNode(node.id)}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
    </div>
  );
}

export default GraphView;
