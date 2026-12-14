import { useEffect, useState } from 'react';
import apiClient from '../api/client';

function UploadPage() {
  const [status, setStatus] = useState('loading');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    let isMounted = true;

    async function checkHealth() {
      try {
        await apiClient.get('/health');
        if (isMounted) {
          setStatus('connected');
        }
      } catch (err) {
        if (isMounted) {
          setStatus('error');
          setErrorMessage(err.message);
        }
      }
    }

    checkHealth();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <section className="card">
      <h1>Upload Project</h1>
      <p className="subtitle">Upload a JS/TS folder to inspect its dependency graph and blast radius.</p>

      <div className={`status-banner status-${status}`}>
        {status === 'loading' && 'Checking backend connection...'}
        {status === 'connected' && 'Backend connected'}
        {status === 'error' && `Backend connection error: ${errorMessage}`}
      </div>
    </section>
  );
}

export default UploadPage;
