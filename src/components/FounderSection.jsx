import React from 'react';
import { GraduationCap, Sparkles, User } from 'lucide-react';
import { FOUNDER_PROFILE } from '../data/nexoraData';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './FounderSection.css';

export default function FounderSection() {
  const [ref, isVisible] = useScrollReveal();

  return (
    <section id="founder" className="section">
      <div className="container">
        <div ref={ref} className={`reveal ${isVisible ? 'is-visible' : ''}`}>
          <div className="section-header">
            <div className="eyebrow eyebrow--violet">
              <span className="eyebrow-dot" aria-hidden="true" />
              <span>Leadership</span>
            </div>
            <h2 className="section-title">Founder</h2>
            <p className="section-subtitle">
              NEXORA is an early-stage initiative founded in India with a focus on disciplined
              engineering, scientific learning, and long-term environmental impact.
            </p>
          </div>

          <article className="card founder-card">
            <div className="founder-card__identity">
              <div className="founder-avatar" aria-hidden="true">
                <span className="founder-avatar__monogram">PV</span>
                <User size={16} className="founder-avatar__icon" />
              </div>
              <div>
                <h3 className="founder-name">{FOUNDER_PROFILE.name}</h3>
                <p className="founder-role">{FOUNDER_PROFILE.role}</p>
                <div className="founder-edu">
                  <GraduationCap size={16} aria-hidden="true" />
                  <span>{FOUNDER_PROFILE.education}</span>
                </div>
              </div>
            </div>

            <div className="founder-card__details">
              <p className="founder-bio">{FOUNDER_PROFILE.bio}</p>

              <div className="founder-interests">
                <div className="founder-interests__label">
                  <Sparkles size={15} aria-hidden="true" />
                  <span>Core Interests &amp; Focus Areas</span>
                </div>
                <ul className="founder-interests__list">
                  {FOUNDER_PROFILE.interests.map((interest) => (
                    <li key={interest} className="founder-interest-pill">
                      {interest}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
