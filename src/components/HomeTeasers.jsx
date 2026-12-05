import React from 'react';
import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, Compass, Cpu, Layers, LineChart, Mail, User } from 'lucide-react';
import './HomeTeasers.css';

// Short entry points to each page. Wording only summarises existing site content.
const TEASERS = [
  { to: '/about', icon: Compass, title: 'About', text: 'Mission, vision and the problems NEXORA is investigating.' },
  { to: '/air-intelligence', icon: LineChart, title: 'Air Intelligence', text: 'PM2.5 and PM10 dashboard, clearly labeled demonstration data.' },
  { to: '/technology', icon: Cpu, title: 'Technology', text: 'The engineering stack and the research principles behind it.' },
  { to: '/divisions', icon: Layers, title: 'Divisions', text: 'Air first, with Water, Climate and Robotics as future directions.' },
  { to: '/founder', icon: User, title: 'Founder', text: 'The person building NEXORA.' },
  { to: '/contact', icon: Mail, title: 'Contact', text: 'Send an inquiry to the NEXORA team.' },
];

export default function HomeTeasers() {
  const reduce = useReducedMotion();

  return (
    <section className="section teasers" aria-labelledby="teasers-title">
      <div className="container">
        <div className="section-header">
          <div className="eyebrow">
            <span className="eyebrow-dot" aria-hidden="true" />
            <span>Explore</span>
          </div>
          <h2 id="teasers-title" className="section-title">Explore NEXORA</h2>
        </div>

        <motion.ul
          className="teasers__grid"
          initial={reduce ? false : 'hidden'}
          whileInView="show"
          viewport={{ once: true, amount: 0.15 }}
          variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
        >
          {TEASERS.map(({ to, icon: Icon, title, text }) => (
            <motion.li
              key={to}
              variants={{
                hidden: { opacity: 0, y: 24 },
                show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } },
              }}
            >
              <Link to={to} className="card teasers__card">
                <span className="teasers__icon"><Icon size={20} aria-hidden="true" /></span>
                <h3>{title}</h3>
                <p>{text}</p>
                <span className="teasers__go">
                  Open <ArrowUpRight size={15} aria-hidden="true" />
                </span>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  );
}
