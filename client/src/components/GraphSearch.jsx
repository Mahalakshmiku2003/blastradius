import { useMemo, useState } from 'react';
import { getFileBaseName, getFolderPath } from '../utils/graphLayout';

function GraphSearch({ nodes, onSelect }) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) {
      return [];
    }
    return nodes
      .filter((node) => node.id.toLowerCase().includes(trimmed))
      .slice(0, 10);
  }, [nodes, query]);

  function handleChoose(fileId) {
    setQuery(fileId);
    setOpen(false);
    onSelect(fileId);
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape') {
      setOpen(false);
    } else if (event.key === 'Enter' && matches.length > 0) {
      event.preventDefault();
      handleChoose(matches[0].id);
    }
  }

  return (
    <div className="graph-search">
      <label htmlFor="graph-file-search" className="sr-only">
        Search files in graph
      </label>
      <input
        id="graph-file-search"
        type="search"
        className="graph-search-input"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
        onKeyDown={handleKeyDown}
        placeholder="Find a file by name or path..."
        autoComplete="off"
      />

      {open && query.trim().length > 0 && (
        <ul className="graph-search-dropdown" role="listbox" aria-label="Matching files">
          {matches.length === 0 ? (
            <li className="graph-search-empty">No matching files</li>
          ) : (
            matches.map((node) => {
              const folder = getFolderPath(node.id);
              return (
                <li key={node.id}>
                  <button
                    type="button"
                    className="graph-search-option"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleChoose(node.id);
                    }}
                  >
                    <span className="graph-search-name">{getFileBaseName(node.id)}</span>
                    {folder && <span className="graph-search-folder">{folder}</span>}
                  </button>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}

export default GraphSearch;
