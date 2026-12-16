import { useCallback, useEffect, useState } from 'react';
import apiClient from '../api/client';

export function useScans() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [creatingDemo, setCreatingDemo] = useState(false);
  const [demoError, setDemoError] = useState('');

  const fetchScans = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await apiClient.get('/scans');
      setScans(response.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScans();
  }, [fetchScans]);

  const createScan = useCallback(async ({ name, files, paths }) => {
    setUploading(true);
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('paths', JSON.stringify(paths));
      for (const file of files) {
        formData.append('files', file);
      }

      const response = await apiClient.post('/scans', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    } catch (err) {
      setUploadError(err.message);
      return null;
    } finally {
      setUploading(false);
    }
  }, []);

  const createDemoScan = useCallback(async () => {
    setCreatingDemo(true);
    setDemoError('');
    try {
      const response = await apiClient.post('/scans/demo');
      return response.data;
    } catch (err) {
      setDemoError(err.message);
      return null;
    } finally {
      setCreatingDemo(false);
    }
  }, []);

  const deleteScan = useCallback(async (id) => {
    setError('');
    try {
      await apiClient.delete(`/scans/${id}`);
      setScans((prev) => prev.filter((scan) => scan.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }, []);

  return {
    scans,
    loading,
    error,
    uploading,
    uploadError,
    setUploadError,
    creatingDemo,
    demoError,
    createScan,
    createDemoScan,
    deleteScan,
    refresh: fetchScans,
  };
}
