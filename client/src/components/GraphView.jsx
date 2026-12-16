import { useMemo, useState } from 'react';
import ReactFlow, { Background, Controls, MarkerType, MiniMap } from 'reactflow';
import 'reactflow/dist/style.css';
import { computeLayeredLayout, getFileBaseName, getFolderPath } from '../utils/graphLayout';
import GraphLegend from './GraphLegend';
import GraphSearch from './GraphSearch';

const LARGE_GRAPH_THRESHOLD = 100;
const EXTERNAL_PREFIX = 'pkg:';

function getNodeRole({ id, isExternal, selectedFile, directSet, transitiveSet, cycleSet }) {
  if (isExternal) {
    return selectedFile ? 'dimmed' : 'external';
  }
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
  selected: { background: '#1d4ed8', border: '2px solid #1e40af', color: '#ffffff' },
  direct: { background: '#fef3c7', border: '2px solid #d97706', color: '#92400e' },
  transitive: { background: '#fee2e2', border: '2px solid #dc2626', color: '#991b1b' },
  cycle: { background: '#ede9fe', border: '2px solid #7c3aed', color: '#5b21b6' },
  external: {
    background: '#f1f5f9',
    border: '1px dashed #64748b',
    color: '#334155',
  },
  dimmed: { background: '#f8fafc', border: '1px solid #e2e8f0', color: '#64748b', opacity: 0.32 },
};

function GraphView({
  nodes,
  edges,
  externals = [],
  selectedFile,
  impact,
  highlightedCycle,
  onSelectNode,
}) {
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [showOnlyAffected, setShowOnlyAffected] = useState(false);
  const [hideExternals, setHideExternals] = useState(false);

  const hasExternals = useMemo(
    () => externals.some((entry) => Array.isArray(entry.packages) && entry.packages.length > 0),
    [externals]
  );

  const { allNodes, allEdges } = useMemo(() => {
    if (!hasExternals || hideExternals) {
      return { allNodes: nodes, allEdges: edges };
    }

    const pkgSet = new Set();
    const extEdges = [];
    for (const entry of externals) {
      for (const pkg of entry.packages || []) {
        const pkgId = `${EXTERNAL_PREFIX}${pkg}`;
        pkgSet.add(pkgId);
        extEdges.push({ from: entry.file, to: pkgId, isExternal: true });
      }
    }

    const extNodes = Array.from(pkgSet)
      .sort()
      .map((id) => ({ id, isExternal: true }));

    return {
      allNodes: [...nodes, ...extNodes],
      allEdges: [...edges, ...extEdges],
    };
  }, [nodes, edges, externals, hasExternals, hideExternals]);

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

  const affectedSet = useMemo(() => {
    if (!selectedFile) {
      return new Set();
    }
    return new Set([selectedFile, ...directSet, ...transitiveSet]);
  }, [selectedFile, directSet, transitiveSet]);

  const cycleSet = useMemo(() => new Set(highlightedCycle || []), [highlightedCycle]);

  const visibleNodes = useMemo(() => {
    if (showOnlyAffected && selectedFile) {
      return allNodes.filter((node) => !node.isExternal && affectedSet.has(node.id));
    }
    return allNodes;
  }, [allNodes, showOnlyAffected, selectedFile, affectedSet]);

  const visibleEdges = useMemo(() => {
    if (showOnlyAffected && selectedFile) {
      return allEdges.filter(
        (edge) => !edge.isExternal && affectedSet.has(edge.from) && affectedSet.has(edge.to)
      );
    }
    return allEdges;
  }, [allEdges, showOnlyAffected, selectedFile, affectedSet]);

  const positions = useMemo(
    () => computeLayeredLayout(visibleNodes, visibleEdges),
    [visibleNodes, visibleEdges]
  );

  const flowNodes = useMemo(
    () =>
      visibleNodes.map((node) => {
        const role = getNodeRole({
          id: node.id,
          isExternal: Boolean(node.isExternal),
          selectedFile,
          directSet,
          transitiveSet,
          cycleSet,
        });
        const pos = positions.get(node.id) || { x: 0, y: 0 };
        const displayName = node.isExternal
          ? node.id.slice(EXTERNAL_PREFIX.length)
          : getFileBaseName(node.id);
        const folderPath = node.isExternal ? 'external package' : getFolderPath(node.id);

        return {
          id: node.id,
          position: pos,
          data: {
            isExternal: Boolean(node.isExternal),
            label: (
              <div className="graph-node-card" title={node.isExternal ? displayName : node.id}>
                <span className="graph-node-name">{displayName}</span>
                {folderPath && (
                  <span
                    className={`graph-node-folder ${
                      role === 'selected' ? 'graph-node-folder-selected' : ''
                    }`}
                  >
                    {folderPath}
                  </span>
                )}
              </div>
            ),
          },
          style: {
            ...NODE_STYLES[role],
            borderRadius: '8px',
            padding: '6px 10px',
            minWidth: '130px',
            cursor: node.isExternal ? 'default' : 'pointer',
          },
        };
      }),
    [visibleNodes, positions, selectedFile, directSet, transitiveSet, cycleSet]
  );

  const flowEdges = useMemo(
    () =>
      visibleEdges.map((edge) => {
        const isCycleEdge = cycleSet.has(edge.from) && cycleSet.has(edge.to);
        const isAffectedEdge =
          selectedFile && affectedSet.has(edge.from) && affectedSet.has(edge.to);

        let stroke = '#64748b';
        let strokeWidth = 1.5;
        let opacity = 0.85;

        if (cycleSet.size > 0) {
          stroke = isCycleEdge ? '#7c3aed' : '#94a3b8';
          strokeWidth = isCycleEdge ? 2.5 : 1.25;
          opacity = isCycleEdge ? 1 : 0.18;
        } else if (selectedFile) {
          stroke = isAffectedEdge ? '#dc2626' : '#94a3b8';
          strokeWidth = isAffectedEdge ? 2.25 : 1.25;
          opacity = isAffectedEdge ? 1 : 0.15;
        } else if (edge.isExternal) {
          stroke = '#94a3b8';
          opacity = 0.6;
        }

        return {
          id: `${edge.from}->${edge.to}`,
          source: edge.from,
          target: edge.to,
          animated: isCycleEdge || Boolean(isAffectedEdge),
          markerEnd: {
            type: MarkerType.ArrowClosed,
            width: 16,
            height: 16,
            color: stroke,
          },
          style: {
            stroke,
            strokeWidth,
            strokeDasharray: edge.isExternal ? '4 4' : undefined,
            opacity,
          },
        };
      }),
    [visibleEdges, cycleSet, selectedFile, affectedSet]
  );

  function handleSearchSelect(fileId) {
    onSelectNode(fileId);
    const pos = positions.get(fileId);
    if (reactFlowInstance && pos) {
      reactFlowInstance.setCenter(pos.x + 80, pos.y + 24, { zoom: 1.15, duration: 350 });
    }
  }

  if (nodes.length === 0) {
    return (
      <div className="card empty-graph">
        <p className="empty-state">This scan contains no files to display.</p>
      </div>
    );
  }

  return (
    <div className="card graph-card">
      <div className="graph-toolbar">
        <GraphSearch nodes={nodes} onSelect={handleSearchSelect} />

        <div className="graph-toggles">
          {selectedFile && (
            <label className="graph-toggle">
              <input
                type="checkbox"
                checked={showOnlyAffected}
                onChange={(e) => setShowOnlyAffected(e.target.checked)}
              />
              <span>Show only affected files</span>
            </label>
          )}

          {hasExternals && (
            <label className="graph-toggle">
              <input
                type="checkbox"
                checked={hideExternals}
                onChange={(e) => setHideExternals(e.target.checked)}
              />
              <span>Hide external packages</span>
            </label>
          )}
        </div>
      </div>

      {!selectedFile && highlightedCycle.length === 0 && (
        <p className="graph-hint">Click a file to see what depends on it (press Esc to clear).</p>
      )}

      {nodes.length > LARGE_GRAPH_THRESHOLD && (
        <p className="graph-large-note">
          Large project ({nodes.length} files): use search above or enable &ldquo;Show only affected
          files&rdquo; after selecting a node.
        </p>
      )}

      <GraphLegend hasExternals={hasExternals && !hideExternals} />

      <div className="graph-canvas">
        <ReactFlow
          nodes={flowNodes}
          edges={flowEdges}
          onInit={setReactFlowInstance}
          onNodeClick={(_event, node) => {
            if (!node.data?.isExternal) {
              onSelectNode(node.id);
            }
          }}
          fitView
        >
          <Background />
          <Controls />
          <MiniMap zoomable pannable />
        </ReactFlow>
      </div>
    </div>
  );
}

export default GraphView;
