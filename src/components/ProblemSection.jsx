import React from 'react';
import { PROBLEM_AREAS } from '../data/nexoraData';
import { useScrollReveal } from '../hooks/useScrollReveal';
import './ProblemSection.css';

function ProblemVisual({ type }) {
  if (type === 'fragmented') {
    return (
      <svg viewBox="0 0 280 96" className="problem-svg" aria-hidden="true">
        <rect x="8" y="10" width="76" height="20" rx="5" fill="#151F32" stroke="#8B9BB0" strokeOpacity="0.4" />
        <text x="46" y="23" textAnchor="middle" fill="#8B9BB0" fontSize="8" fontFamily="monospace">NODE_CSV</text>

        <rect x="8" y="38" width="76" height="20" rx="5" fill="#151F32" stroke="#A78BFA" strokeOpacity="0.45" />
        <text x="46" y="51" textAnchor="middle" fill="#A78BFA" fontSize="8" fontFamily="monospace">RAW_JSON</text>

        <rect x="8" y="66" width="76" height="20" rx="5" fill="#151F32" stroke="#55E6C1" strokeOpacity="0.45" />
        <text x="46" y="79" textAnchor="middle" fill="#55E6C1" fontSize="8" fontFamily="monospace">LOG_STREAM</text>

        <path d="M88 20 C128 20, 128 48, 166 48" stroke="#8B9BB0" strokeOpacity="0.45" strokeDasharray="4 3" fill="none" />
        <path d="M88 48 L166 48" stroke="#A78BFA" strokeOpacity="0.6" strokeDasharray="4 3" fill="none" />
        <path d="M88 76 C128 76, 128 48, 166 48" stroke="#55E6C1" strokeOpacity="0.6" strokeDasharray="4 3" fill="none" />

        <rect x="170" y="24" width="102" height="48" rx="8" fill="rgba(85, 230, 193, 0.08)" stroke="#55E6C1" strokeOpacity="0.4" />
        <text x="221" y="45" textAnchor="middle" fill="#FFFFFF" fontSize="9" fontWeight="600">Unified Schema</text>
        <text x="221" y="59" textAnchor="middle" fill="#55E6C1" fontSize="7.5" fontFamily="monospace">ISO-8601 · µg/m³</text>
      </svg>
    );
  }

  if (type === 'analysis') {
    return (
      <svg viewBox="0 0 280 96" className="problem-svg" aria-hidden="true">
        <line x1="12" y1="78" x2="268" y2="78" stroke="#8B9BB0" strokeOpacity="0.25" />
        <line x1="12" y1="48" x2="268" y2="48" stroke="#8B9BB0" strokeOpacity="0.14" strokeDasharray="3 3" />
        <polyline
          points="16,66 36,30 56,72 76,20 96,60 116,44 136,16 156,58 176,34 196,68 216,28 236,54 260,40"
          fill="none"
          stroke="#8B9BB0"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />
        <path
          d="M16,58 Q66,46 116,42 T216,44 T260,42"
          fill="none"
          stroke="#55E6C1"
          strokeWidth="2.4"
        />
        <circle cx="136" cy="16" r="4" fill="#A78BFA" />
        <text x="145" y="19" fill="#DDD6FE" fontSize="8" fontFamily="monospace">Anomaly Flag</text>
      </svg>
    );
  }

  if (type === 'patterns') {
    const bars = [22, 18, 26, 48, 62, 54, 38, 34, 42, 68, 74, 46];
    return (
      <svg viewBox="0 0 280 96" className="problem-svg" aria-hidden="true">
        {bars.map((h, i) => {
          const x = 16 + i * 21;
          const isPeak = h >= 60;
          return (
            <rect
              key={i}
              x={x}
              y={82 - h}
              width="13"
              height={h}
              rx="3"
              fill={isPeak ? '#A78BFA' : '#55E6C1'}
              fillOpacity={isPeak ? 0.85 : 0.45}
            />
          );
        })}
        <text x="16" y="93" fill="#8B9BB0" fontSize="7.5" fontFamily="monospace">00h</text>
        <text x="104" y="93" fill="#DDD6FE" fontSize="7.5" fontFamily="monospace">Morning Peak</text>
        <text x="206" y="93" fill="#DDD6FE" fontSize="7.5" fontFamily="monospace">Evening</text>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 280 96" className="problem-svg" aria-hidden="true">
      <line x1="140" y1="12" x2="140" y2="82" stroke="#A78BFA" strokeDasharray="4 3" strokeWidth="1.4" />
      <text x="72" y="20" textAnchor="middle" fill="#8B9BB0" fontSize="8" fontFamily="monospace">PRE-BASELINE</text>
      <text x="210" y="20" textAnchor="middle" fill="#55E6C1" fontSize="8" fontFamily="monospace">POST-ACTION</text>
      <path d="M16,42 L58,36 L98,44 L136,34" fill="none" stroke="#8B9BB0" strokeWidth="2" />
      <path d="M144,44 L182,54 L222,60 L264,66" fill="none" stroke="#55E6C1" strokeWidth="2.4" />
      <circle cx="140" cy="39" r="3.5" fill="#A78BFA" />
      <text x="148" y="80" fill="#55E6C1" fontSize="7.5" fontFamily="monospace">Evaluated Delta</text>
    </svg>
  );
}

export default function ProblemSection() {
  const [ref, isVisible] = useScrollReveal();

  return (
    <section id="problem" className="section section--alt">
      <div className="container">
        <div
          ref={ref}
          className={`reveal ${isVisible ? 'is-visible' : ''}`}
        >
          <div className="section-header">
            <div className="eyebrow eyebrow--violet">
              <span className="eyebrow-dot" aria-hidden="true" />
              <span>The Problem Space</span>
            </div>
            <h2 className="section-title">
              Environmental Challenges Need Better Intelligence.
            </h2>
            <p className="section-subtitle">
              Environmental monitoring generates growing volumes of raw readings, yet turning
              scattered measurements into clear insight remains difficult. These are four key
              challenges NEXORA is actively investigating—framed as research questions rather than
              blanket claims.
            </p>
          </div>

          <div className="problem__grid">
            {PROBLEM_AREAS.map((area) => (
              <article key={area.number} className="card problem__card">
                <div className="problem__card-top">
                  <span className="problem__number">{area.number}</span>
                  <span className="badge badge--neutral">{area.investigationNote}</span>
                </div>

                <h3 className="problem__card-title">{area.title}</h3>
                <p className="problem__card-summary">{area.summary}</p>

                <div className="problem__visual-box">
                  <ProblemVisual type={area.visualType} />
                </div>

                <ul className="problem__tags" aria-label={`${area.title} focus points`}>
                  {area.metrics.map((metric) => (
                    <li key={metric} className="problem__tag">
                      {metric}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
