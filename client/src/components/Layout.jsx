import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import apiClient from '../api/client';

function Layout({ children }) {
  const [healthStatus, setHealthStatus] = useState('loading');
  const [healthError, setHealthError] = useState('');

  useEffect(() => {
    let isMounted = true;
    apiClient
      .get('/health')
      .then(() => {
        if (isMounted) setHealthStatus('connected');
      })
      .catch((err) => {
        if (isMounted) {
          setHealthStatus('error');
          setHealthError(err.message);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const statusLabel =
    healthStatus === 'connected'
      ? 'Server connected'
      : healthStatus === 'loading'
        ? 'Waking up server, this can take up to a minute'
        : 'Server unreachable';

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-brand">
            <Link to="/" className="app-title">
              BlastRadius
            </Link>
            <span className="app-tagline">JS/TS dependency graph &amp; change impact analyzer</span>
          </div>

          <div
            className={`header-status header-status-${healthStatus}`}
            role="status"
            aria-live="polite"
            title={healthError || statusLabel}
          >
            <span className="status-dot" aria-hidden="true" />
            <span>{statusLabel}</span>
          </div>
        </div>
      </header>

      <main className="app-main">{children}</main>

      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>BlastRadius — Static dependency &amp; blast radius analysis</span>
          <a
            href="https://github.com/Mahalakshmiku2003/blastradius"
            target="_blank"
            rel="noreferrer"
          >
            GitHub Repository
          </a>
        </div>
      </footer>
    </div>
  );
}

export default Layout;
