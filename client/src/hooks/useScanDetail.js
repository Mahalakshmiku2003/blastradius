import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';

export function useScanDetail(scanId) {
  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedFile, setSelectedFile] = useState('');
  const [impact, setImpact] = useState(null);
  const [impactLoading, setImpactLoading] = useState(false);
  const [impactError, setImpactError] = useState('');

  const [analyses, setAnalyses] = useState([]);
  const [latestAnalysis, setLatestAnalysis] = useState(null);
  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function loadScanAndAnalyses() {
      setLoading(true);
      setError('');
      setSelectedFile('');
      setImpact(null);
      setLatestAnalysis(null);

      try {
        const [scanRes, analysesRes] = await Promise.all([
          apiClient.get(`/scans/${scanId}`),
          apiClient.get(`/scans/${scanId}/analyses`),
        ]);

        if (isMounted) {
          setScan(scanRes.data);
          setAnalyses(analysesRes.data);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadScanAndAnalyses();

    return () => {
      isMounted = false;
    };
  }, [scanId]);

  const selectFile = useCallback(
    async (filePath) => {
      setSelectedFile(filePath);
      setImpactLoading(true);
      setImpactError('');
      setExplainError('');
      setLatestAnalysis(null);

      try {
        const res = await apiClient.get(`/scans/${scanId}/impact`, {
          params: { file: filePath },
        });
        setImpact(res.data);
      } catch (err) {
        setImpact(null);
        setImpactError(err.message);
      } finally {
        setImpactLoading(false);
      }
    },
    [scanId]
  );

  const clearSelection = useCallback(() => {
    setSelectedFile('');
    setImpact(null);
    setImpactError('');
    setExplainError('');
    setLatestAnalysis(null);
  }, []);

  const explainImpact = useCallback(async () => {
    if (!selectedFile) {
      return;
    }

    setExplaining(true);
    setExplainError('');

    try {
      const res = await apiClient.post(`/scans/${scanId}/analyses`, {
        file: selectedFile,
      });
      setLatestAnalysis(res.data);
      setAnalyses((prev) => [res.data, ...prev]);
    } catch (err) {
      setExplainError(err.message);
    } finally {
      setExplaining(false);
    }
  }, [scanId, selectedFile]);

  return {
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
  };
}
