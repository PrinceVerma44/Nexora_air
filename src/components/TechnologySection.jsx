import React from 'react';
import { Code2, Database, GitBranch, LayoutDashboard, LineChart, Cpu } from 'lucide-react';
import { TECH_STACK } from '../data/nexoraData';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './TechnologySection.css';

const TECH_ICONS = [Code2, Database, LayoutDashboard, LineChart, GitBranch, Cpu];

export default function TechnologySection() {
  const [ref, isVisible] = useScrollReveal();

  return (
    <section id="technology" className="section section--alt">
      <div className="container">
        <div ref={ref} className={`reveal ${isVisible ? 'is-visible' : ''}`}>
          <div className="section-header">
            <div className="eyebrow">
              <span className="eyebrow-dot" aria-hidden="true" />
              <span>Planned Technology Stack</span>
            </div>
            <h2 className="section-title">
              Transparent Statistics First. Machine Learning When Verified.
            </h2>
            <p className="section-subtitle">
              NEXORA&apos;s initial software architecture deliberately prioritises statistical
              analysis and transparent, auditable rules before introducing machine-learning
              models—ensuring every reading and flag can be traced back to clear mathematical logic.
            </p>
          </div>

          {/* Two-Phase Analytical Architecture Callout */}
          <div className="tech-pipeline" aria-label="Analytical progression">
            <div className="tech-phase">
              <span className="badge badge--teal">Phase 1 · Initial Foundation</span>
              <h3>Statistical Analysis &amp; Transparent Rules</h3>
              <p>
                Data cleaning, timestamp alignment, rolling averages, baseline comparison, and
                explainable threshold/deviation flags built in Python and Pandas.
              </p>
            </div>
            <div className="tech-phase__arrow" aria-hidden="true">
              →
            </div>
            <div className="tech-phase">
              <span className="badge badge--violet">Phase 2 · Future Expansion</span>
              <h3>Validated Machine-Learning Models</h3>
              <p>
                Short-term trend forecasting, sensor-drift estimation, and intervention-impact
                modelling introduced only once underlying data quality is rigorously established.
              </p>
            </div>
          </div>

          <div className="tech-grid">
            {TECH_STACK.map((item, idx) => {
              const Icon = TECH_ICONS[idx % TECH_ICONS.length];
              const isFuture = item.stage.includes('Next-Phase');
              return (
                <article key={item.name} className="card tech-card">
                  <div className="tech-card__top">
                    <div
                      className={`tech-card__icon ${
                        isFuture ? 'tech-card__icon--violet' : ''
                      }`}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </div>
                    <span className={`badge ${isFuture ? 'badge--violet' : 'badge--neutral'}`}>
                      {item.stage}
                    </span>
                  </div>
                  <h3>{item.name}</h3>
                  <p>{item.role}</p>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
