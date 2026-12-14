import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useScanDetail } from '../hooks/useScanDetail';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBanner from '../components/ErrorBanner';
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
    explainImpact,
  } = useScanDetail(id);

  const [selectedCycleIndex, setSelectedCycleIndex] = useState(null);

  if (loading) {
    return (
      <section className="card">
        <LoadingSpinner label="Loading scan..." />
      </section>
    );
  }

  if (error || !scan) {
    return (
      <section className="card page-stack">
        <ErrorBanner message={error || 'Scan could not be loaded.'} />
        <div>
          <Link to="/" className="btn btn-secondary">
            Back to Upload
          </Link>
        </div>
      </section>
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

      <section className="card">
        <h2>Past Analyses ({analyses.length})</h2>
        {analyses.length === 0 ? (
          <p className="empty-state">
            No saved analyses yet. Click a file and press &quot;Explain impact&quot; to create one.
          </p>
        ) : (
          <div className="analyses-list">
            {analyses.map((analysis) => (
              <AnalysisCard key={analysis._id} analysis={analysis} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default ScanPage;
