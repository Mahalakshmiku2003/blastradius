import { Link } from 'react-router-dom';

function Layout({ children }) {
  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="app-title">
          BlastRadius
        </Link>
      </header>
      <main className="app-main">{children}</main>
    </div>
  );
}

export default Layout;
