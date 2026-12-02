import React from 'react';
import { CheckCircle2, Shield } from 'lucide-react';
import { RESEARCH_PILLARS } from '../data/nexoraData';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './ResearchSection.css';

export default function ResearchSection() {
  const [ref, isVisible] = useScrollReveal();

  return (
    <section id="research" className="section section--alt">
      <div className="container">
        <div ref={ref} className={`reveal ${isVisible ? 'is-visible' : ''}`}>
          <div className="research__layout">
            <div className="research__intro">
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>Research &amp; Innovation</span>
              </div>
              <h2 className="section-title">
                Evidence Before Assumptions. A Research-First Philosophy.
              </h2>
              <p className="section-subtitle">
                Environmental decisions affect communities, public infrastructure, and ecosystems,
                so they should be based on reliable evidence. NEXORA treats software engineering as
                an extension of scientific inquiry—validating inputs, questioning anomalies, and
                documenting uncertainty.
              </p>

              <div className="research__statement">
                <Shield size={20} className="research__shield" aria-hidden="true" />
                <div>
                  <strong>Scientific Accountability</strong>
                  <p>
                    Simulated prototypes are always labeled explicitly, and analytical outputs
                    prioritise interpretability over opaque claims.
                  </p>
                </div>
              </div>
            </div>

            <div className="research__grid">
              {RESEARCH_PILLARS.map((pillar) => (
                <article key={pillar.title} className="card research__card">
                  <div className="research__card-head">
                    <CheckCircle2 size={18} className="research__check" aria-hidden="true" />
                    <h3>{pillar.title}</h3>
                  </div>
                  <p>{pillar.description}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
