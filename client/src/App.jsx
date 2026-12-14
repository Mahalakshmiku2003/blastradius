import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import UploadPage from './pages/UploadPage';
import ScanPage from './pages/ScanPage';

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<UploadPage />} />
          <Route path="/scans/:id" element={<ScanPage />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}

export default App;
