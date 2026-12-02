import React from 'react';
import { BrainCircuit, Cpu, FlaskConical, LineChart, Microscope, ShieldCheck, Target, Eye } from 'lucide-react';
import { ABOUT_DISCIPLINES, CORE_VALUES } from '../data/nexoraData';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './AboutSection.css';

const DISCIPLINE_ICONS = {
  ai: BrainCircuit,
  sensors: Cpu,
  science: FlaskConical,
  analytics: LineChart,
  research: Microscope,
};

export default function AboutSection() {
  const [ref, isVisible] = useScrollReveal();

  return (
    <section id="about" className="section">
      <div className="container">
        <div
          ref={ref}
          className={`about__wrapper reveal ${isVisible ? 'is-visible' : ''}`}
        >
          <div className="about__intro-grid">
            <div>
              <div className="eyebrow">
                <span className="eyebrow-dot" aria-hidden="true" />
                <span>About NEXORA</span>
              </div>
              <h2 className="section-title">
                Technology with a Purpose. Intelligence for the Planet.
              </h2>
              <p className="section-subtitle">
                NEXORA is an emerging environmental technology venture founded in India, focused on
                building intelligent software and analytical tools for environmental monitoring,
                data analysis and decision support.
              </p>
              <p className="about__body-note">
                Beginning with roadside air-pollution intelligence, NEXORA is developing foundational
                analytical pipelines before expanding over the long term into water monitoring,
                climate intelligence and environmental robotics.
              </p>
            </div>

            <div className="about__mv-stack">
              <article className="card about__mv-card">
                <div className="about__mv-header">
                  <Target size={20} className="about__icon-teal" aria-hidden="true" />
                  <h3>Mission</h3>
                </div>
                <p>
                  Build intelligent technologies that help people understand, monitor and improve
                  the environment.
                </p>
              </article>

              <article className="card about__mv-card">
                <div className="about__mv-header">
                  <Eye size={20} className="about__icon-violet" aria-hidden="true" />
                  <h3>Vision</h3>
                </div>
                <p>
                  A world where environmental problems are detected early and addressed using
                  science and technology.
                </p>
              </article>
            </div>
          </div>

          <div className="about__disciplines-block">
            <div className="about__subhead">
              <h3>Interdisciplinary Approach</h3>
              <p>Five foundational pillars guiding NEXORA&apos;s research and software architecture.</p>
            </div>

            <div className="about__disciplines-grid">
              {ABOUT_DISCIPLINES.map((item) => {
                const Icon = DISCIPLINE_ICONS[item.id] || BrainCircuit;
                return (
                  <article key={item.id} className="card about__discipline-card">
                    <div className="about__discipline-icon">
                      <Icon size={20} aria-hidden="true" />
                    </div>
                    <h4>{item.title}</h4>
                    <p>{item.description}</p>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="about__values-bar">
            <div className="about__values-label">
              <ShieldCheck size={18} className="about__icon-teal" aria-hidden="true" />
              <span>Core Principles</span>
            </div>
            <div className="about__values-grid">
              {CORE_VALUES.map((val) => (
                <div key={val.title} className="about__value-item">
                  <h4>{val.title}</h4>
                  <p>{val.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
