import { Link } from 'react-router-dom';

function Layout({ children }) {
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
