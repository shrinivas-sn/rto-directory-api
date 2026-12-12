import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import HomePage from './pages/HomePage.jsx';
import DocsPage from './pages/DocsPage.jsx';
import RtoCodeListPage from './pages/RtoCodeListPage.jsx';
import PlaygroundPage from './pages/PlaygroundPage.jsx';
import GuidesPage from './pages/GuidesPage.jsx';
import StatusPage from './pages/StatusPage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

export function AppContent() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    fetch('/health')
      .then((res) => setIsOnline(res.ok))
      .catch(() => setIsOnline(false));
  }, []);

  return (
    <div className="app-shell">
      <Navbar isOnline={isOnline} />
      <main className="main-wrap">
        <ErrorBoundary>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/docs" element={<DocsPage />} />
            <Route path="/rto-code-list" element={<RtoCodeListPage />} />
            <Route path="/playground" element={<PlaygroundPage />} />
            <Route path="/guides" element={<GuidesPage />} />
            <Route path="/guides/:id" element={<GuidesPage />} />
            <Route path="/status" element={<StatusPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </ErrorBoundary>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}
