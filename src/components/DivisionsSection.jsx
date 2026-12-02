import React from 'react';
import { Wind, Droplets, Globe2, Bot } from 'lucide-react';
import { FUTURE_DIVISIONS } from '../data/nexoraData';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './DivisionsSection.css';

const DIVISION_ICONS = {
  'NEXORA AIR': Wind,
  'NEXORA WATER': Droplets,
  'NEXORA CLIMATE': Globe2,
  'NEXORA ROBOTICS': Bot,
};

export default function DivisionsSection() {
  const [ref, isVisible] = useScrollReveal();

  return (
    <section id="divisions" className="section">
      <div className="container">
        <div ref={ref} className={`reveal ${isVisible ? 'is-visible' : ''}`}>
          <div className="divisions__head">
            <div className="section-header">
              <div className="eyebrow eyebrow--violet">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>Long-Term R&amp;D Roadmap</span>
              </div>
              <h2 className="section-title">Future Technology Divisions</h2>
              <p className="section-subtitle">
                NEXORA begins with roadside air-pollution intelligence and envisions a broader
                multi-domain environmental platform over time. The divisions below represent{' '}
                <strong>future research and development directions</strong>, not existing
                commercial products.
              </p>
            </div>
          </div>

          <div className="divisions-grid">
            {FUTURE_DIVISIONS.map((div) => {
              const Icon = DIVISION_ICONS[div.name] || Wind;
              const isViolet = div.accent === 'violet';
              return (
                <article
                  key={div.name}
                  className={`card division-card ${
                    isViolet ? 'division-card--violet' : 'division-card--teal'
                  }`}
                >
                  <div className="division-card__meta">
                    <span className="division-card__code">{div.code}</span>
                    <span className={`badge ${isViolet ? 'badge--violet' : 'badge--teal'}`}>
                      {div.status}
                    </span>
                  </div>

                  <div className="division-card__icon">
                    <Icon size={24} aria-hidden="true" />
                  </div>

                  <h3>{div.name}</h3>
                  <p className="division-card__lead">{div.description}</p>
                  <p className="division-card__detail">{div.detail}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
