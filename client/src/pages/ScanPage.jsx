import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useScanDetail } from '../hooks/useScanDetail';
import { Card, EmptyState, ErrorMessage, Skeleton, Spinner } from '../components/ui';
import ScanSummary from '../components/ScanSummary';
import GraphView from '../components/GraphView';
import ImpactPanel from '../components/ImpactPanel';
import AnalysisCard from '../components/AnalysisCard';

function ScanPage() {
  const { id } = useParams();
  const {
    scan,
    loading,
    error,
    selectedFile,
    impact,
    impactLoading,
    impactError,
    analyses,
    latestAnalysis,
    explaining,
    explainError,
    selectFile,
    clearSelection,
    explainImpact,
  } = useScanDetail(id);

  const [selectedCycleIndex, setSelectedCycleIndex] = useState(null);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        clearSelection();
        setSelectedCycleIndex(null);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clearSelection]);

  if (loading) {
    return (
      <Card className="page-stack">
        <Spinner label="Loading scan..." />
        <Skeleton lines={4} />
      </Card>
    );
  }

  if (error || !scan) {
    return (
      <Card className="page-stack">
        <ErrorMessage message={error || 'Scan could not be loaded.'} />
        <div>
          <Link to="/" className="btn btn-secondary">
            Back to Upload
          </Link>
        </div>
      </Card>
    );
  }

  const highlightedCycle =
    selectedCycleIndex !== null ? scan.cycles?.[selectedCycleIndex] || [] : [];

  function handleSelectNode(fileId) {
    setSelectedCycleIndex(null);
    selectFile(fileId);
  }

  return (
    <div className="page-stack">
      <ScanSummary
        scan={scan}
        selectedCycleIndex={selectedCycleIndex}
        onSelectCycle={setSelectedCycleIndex}
      />

      <div className="scan-workspace">
        <GraphView
          nodes={scan.nodes}
          edges={scan.edges}
          externals={scan.externals}
          selectedFile={selectedFile}
          impact={impact}
          highlightedCycle={highlightedCycle}
          onSelectNode={handleSelectNode}
        />

        <ImpactPanel
          selectedFile={selectedFile}
          impact={impact}
          impactLoading={impactLoading}
          impactError={impactError}
          latestAnalysis={latestAnalysis}
          explaining={explaining}
          explainError={explainError}
          onExplain={explainImpact}
          onSelectFile={handleSelectNode}
        />
      </div>

      <Card>
        <h2>Past Analyses ({analyses.length})</h2>
        {analyses.length === 0 ? (
          <EmptyState
            title="No saved analyses yet"
            description='Click a file node and press "Explain impact" to generate and save an analysis.'
          />
        ) : (
          <div className="analyses-list">
            {analyses.map((analysis) => (
              <AnalysisCard key={analysis._id} analysis={analysis} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export default ScanPage;
