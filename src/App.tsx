import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import Layout from './components/Layout';
import ProductManagement from './pages/ProductManagement';
import Analytics from './pages/Analytics';

function App() {
  return (
    <Router>
      <Layout user={null} signOut={() => {}}>
        <Routes>
          <Route path="/" element={<ProductManagement />} />
          <Route path="/analytics" element={<Analytics />} />
        </Routes>
      </Layout>
    </Router>
  );
}

export default App;
