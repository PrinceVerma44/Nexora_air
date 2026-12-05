import React from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RouteProgress from './components/RouteProgress';
import PageTransition from './components/PageTransition';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import AirIntelligencePage from './pages/AirIntelligencePage';
import TechnologyPage from './pages/TechnologyPage';
import DivisionsPage from './pages/DivisionsPage';
import FounderPage from './pages/FounderPage';
import ContactPage from './pages/ContactPage';

const ROUTES = [
  { path: '/', title: 'NEXORA — Intelligence for a Living Planet', element: <HomePage /> },
  { path: '/about', title: 'About | NEXORA', element: <AboutPage /> },
  { path: '/air-intelligence', title: 'Air Intelligence | NEXORA', element: <AirIntelligencePage /> },
  { path: '/technology', title: 'Technology & Research | NEXORA', element: <TechnologyPage /> },
  { path: '/divisions', title: 'Divisions | NEXORA', element: <DivisionsPage /> },
  { path: '/founder', title: 'Founder | NEXORA', element: <FounderPage /> },
  { path: '/contact', title: 'Contact | NEXORA', element: <ContactPage /> },
];

export default function App() {
  const location = useLocation();

  return (
    <>
      <a href="#main-content" className="skip-link" onClick={(e) => {
        // HashRouter owns the URL hash, so move focus manually instead of changing the hash
        e.preventDefault();
        document.getElementById('main-content')?.focus();
      }}>
        Skip to main content
      </a>
      <RouteProgress />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <AnimatePresence mode="wait" onExitComplete={() => window.scrollTo(0, 0)}>
          <Routes location={location} key={location.pathname}>
            {ROUTES.map((r) => (
              <Route
                key={r.path}
                path={r.path}
                element={<PageTransition title={r.title}>{r.element}</PageTransition>}
              />
            ))}
            <Route
              path="*"
              element={
                <PageTransition title="Page not found | NEXORA">
                  <NotFound />
                </PageTransition>
              }
            />
          </Routes>
        </AnimatePresence>
      </main>
      <Footer />
    </>
  );
}

function NotFound() {
  return (
    <section className="section">
      <div className="container">
        <h1 className="section-title">Page not found</h1>
        <p className="section-subtitle">That page does not exist. Use the navigation above to continue.</p>
      </div>
    </section>
  );
}
