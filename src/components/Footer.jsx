import React from 'react';
import { Link } from 'react-router-dom';
import { FOOTER_LINKS } from '../data/nexoraData';
import './Footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__brand">
          <span className="footer__wordmark">NEXORA</span>
          <p className="footer__tagline">Intelligence for a Living Planet.</p>
        </div>

        <nav className="footer__nav" aria-label="Footer navigation">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.to} to={link.to} className="footer__link">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="footer__bottom">
          <p>Copyright NEXORA.</p>
          <p className="footer__origin">Emerging Environmental Technology Venture · India</p>
        </div>
      </div>
    </footer>
  );
}
