import React, { useEffect } from 'react';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import AboutSection from './components/AboutSection';
import ProblemSection from './components/ProblemSection';
import AirIntelligenceSection from './components/AirIntelligenceSection';
import TechnologySection from './components/TechnologySection';
import DivisionsSection from './components/DivisionsSection';
import ResearchSection from './components/ResearchSection';
import FounderSection from './components/FounderSection';
import ContactSection from './components/ContactSection';
import Footer from './components/Footer';

export default function App() {
  // Ensure fresh root visits start cleanly at the top (HOME section)
  useEffect(() => {
    if (!window.location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content">
        <HeroSection />
        <AboutSection />
        <ProblemSection />
        <AirIntelligenceSection />
        <TechnologySection />
        <DivisionsSection />
        <ResearchSection />
        <FounderSection />
        <ContactSection />
      </main>
      <Footer />
    </>
  );
}
