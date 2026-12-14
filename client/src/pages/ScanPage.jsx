import { useParams } from 'react-router-dom';

function ScanPage() {
  const { id } = useParams();

  return (
    <section className="card">
      <h1>Scan Results</h1>
      <p className="subtitle">Viewing scan: {id}</p>
    </section>
  );
}

export default ScanPage;
