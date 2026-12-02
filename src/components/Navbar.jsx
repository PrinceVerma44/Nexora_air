import React, { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS } from '../data/nexoraData';
import './Navbar.css';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState('home');

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 24);

      const scrollPos = window.scrollY + 140;
      let current = 'home';
      for (const link of NAV_LINKS) {
        const id = link.href.slice(1);
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollPos) {
          current = id;
        }
      }
      setActiveId(current);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = () => {
    setMobileOpen(false);
  };

  return (
    <header className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}>
      <div className="container navbar__inner">
        <a href="#home" className="navbar__brand" aria-label="NEXORA Home">
          <svg
            width="32"
            height="32"
            viewBox="0 0 64 64"
            fill="none"
            aria-hidden="true"
            className="navbar__logo"
          >
            <rect width="64" height="64" rx="14" fill="#151F32" stroke="#55E6C1" strokeOpacity="0.35" strokeWidth="2" />
            <circle cx="32" cy="32" r="20" stroke="#55E6C1" strokeOpacity="0.28" strokeWidth="1.5" />
            <path
              d="M21 42V22L43 42V22"
              stroke="#FFFFFF"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="43" cy="22" r="3.5" fill="#55E6C1" />
          </svg>
          <span className="navbar__wordmark">NEXORA</span>
        </a>

        <nav className="navbar__nav" aria-label="Primary navigation">
          {NAV_LINKS.map((item) => {
            const isActive = activeId === item.href.slice(1);
            return (
              <a
                key={item.href}
                href={item.href}
                className={`navbar__link ${isActive ? 'navbar__link--active' : ''}`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div className="navbar__actions">
          <a href="#air-intelligence" className="btn btn--primary btn--sm navbar__cta">
            Air Intelligence
          </a>
          <button
            type="button"
            className="navbar__toggle"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          id="mobile-navigation"
          className="navbar__mobile"
          aria-label="Mobile navigation"
        >
          <div className="container navbar__mobile-list">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className={`navbar__mobile-link ${
                  activeId === item.href.slice(1) ? 'navbar__mobile-link--active' : ''
                }`}
              >
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
