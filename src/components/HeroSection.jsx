import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Radio } from 'lucide-react';
import './HeroSection.css';

export default function HeroSection() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationId;
    let width = 0;
    let height = 0;
    let time = 0;

    const particles = Array.from({ length: 68 }, (_, idx) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00035,
      vy: -0.00018 - Math.random() * 0.00035,
      size: 1.2 + (idx % 3) * 0.9,
      isViolet: idx % 4 === 0,
      alpha: 0.28 + (idx % 5) * 0.12,
    }));

    const globePoints = Array.from({ length: 140 }, (_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 140);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return { phi, theta, isAccent: i % 6 === 0 };
    });

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Subtle atmospheric radial glow
      const cx = width > 900 ? width * 0.74 : width * 0.5;
      const cy = width > 900 ? height * 0.52 : height * 0.68;
      const radius = Math.min(width, height) * (width > 900 ? 0.34 : 0.32);

      const radialGlow = ctx.createRadialGradient(cx, cy, radius * 0.15, cx, cy, radius * 1.9);
      radialGlow.addColorStop(0, 'rgba(85, 230, 193, 0.14)');
      radialGlow.addColorStop(0.45, 'rgba(167, 139, 250, 0.08)');
      radialGlow.addColorStop(1, 'rgba(16, 24, 39, 0)');
      ctx.fillStyle = radialGlow;
      ctx.fillRect(0, 0, width, height);

      // Environmental data stream curves across the background
      for (let s = 0; s < 4; s++) {
        ctx.beginPath();
        const baseY = height * (0.28 + s * 0.16);
        for (let x = 0; x <= width; x += 24) {
          const wave =
            Math.sin(x * 0.0045 + time * 0.65 + s * 1.2) * 26 +
            Math.cos(x * 0.009 - time * 0.4 + s) * 12;
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle =
          s % 2 === 0 ? 'rgba(85, 230, 193, 0.09)' : 'rgba(167, 139, 250, 0.08)';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }

      // Futuristic Earth-inspired telemetry sphere
      ctx.save();
      ctx.translate(cx, cy);

      // Outer atmospheric rings
      for (let r = 1; r <= 2; r++) {
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          radius * (1.16 + r * 0.12),
          radius * (0.42 + r * 0.08),
          -0.28 + r * 0.18,
          0,
          Math.PI * 2
        );
        ctx.strokeStyle =
          r === 1 ? 'rgba(85, 230, 193, 0.22)' : 'rgba(167, 139, 250, 0.18)';
        ctx.lineWidth = 1;
        ctx.setLineDash([5, 7]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Globe outline
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(85, 230, 193, 0.24)';
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Projected 3D lattice nodes on Earth sphere
      const projected = [];
      for (const pt of globePoints) {
        const rotTheta = pt.theta + time * 0.22;
        const x3 = Math.sin(pt.phi) * Math.cos(rotTheta);
        const y3 = Math.cos(pt.phi);
        const z3 = Math.sin(pt.phi) * Math.sin(rotTheta);

        if (z3 > -0.25) {
          const px = x3 * radius;
          const py = y3 * radius;
          const depth = (z3 + 1) / 2;
          projected.push({ px, py, depth, isAccent: pt.isAccent });

          ctx.beginPath();
          ctx.arc(px, py, pt.isAccent ? 2.4 : 1.5, 0, Math.PI * 2);
          ctx.fillStyle = pt.isAccent
            ? `rgba(167, 139, 250, ${0.35 + depth * 0.55})`
            : `rgba(85, 230, 193, ${0.22 + depth * 0.58})`;
          ctx.fill();
        }
      }

      // Connect nearby front-facing lattice nodes
      ctx.lineWidth = 0.7;
      for (let i = 0; i < projected.length; i++) {
        for (let j = i + 1; j < projected.length; j++) {
          const dx = projected[i].px - projected[j].px;
          const dy = projected[i].py - projected[j].py;
          const distSq = dx * dx + dy * dy;
          if (distSq < (radius * 0.34) ** 2) {
            const opacity = (1 - Math.sqrt(distSq) / (radius * 0.34)) * 0.22;
            ctx.beginPath();
            ctx.moveTo(projected[i].px, projected[i].py);
            ctx.lineTo(projected[j].px, projected[j].py);
            ctx.strokeStyle = `rgba(85, 230, 193, ${opacity})`;
            ctx.stroke();
          }
        }
      }
      ctx.restore();

      // Floating atmospheric particles
      for (const p of particles) {
        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -0.05) p.y = 1.05;
          if (p.x < -0.05) p.x = 1.05;
          if (p.x > 1.05) p.x = -0.05;
        }
        const px = p.x * width;
        const py = p.y * height;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.isViolet
          ? `rgba(167, 139, 250, ${p.alpha})`
          : `rgba(85, 230, 193, ${p.alpha})`;
        ctx.fill();
      }
    };

    const tick = () => {
      time += 0.014;
      drawFrame();
      if (!prefersReducedMotion) {
        animationId = requestAnimationFrame(tick);
      }
    };

    resize();
    tick();
    window.addEventListener('resize', resize);

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <section id="home" className="hero">
      <canvas ref={canvasRef} className="hero__canvas" aria-hidden="true" />
      <div className="hero__vignette" aria-hidden="true" />

      <div className="container hero__content">
        <div className="hero__main">
          <div className="badge badge--teal hero__badge">
            <Radio size={13} aria-hidden="true" />
            <span>Emerging Environmental AI Venture · Founded in India</span>
          </div>

          <p className="hero__brand-name">NEXORA</p>

          <h1 className="hero__headline">
            INTELLIGENCE FOR A <span className="hero__headline-accent">LIVING PLANET.</span>
          </h1>

          <p className="hero__subcopy">
            &ldquo;Turning environmental data into meaningful intelligence through science,
            technology and artificial intelligence.&rdquo;
          </p>

          <div className="hero__actions">
            <Link to="/air-intelligence" className="btn btn--primary">
              <span>Explore Our Technology</span>
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <Link to="/about" className="btn btn--secondary">
              <Compass size={18} aria-hidden="true" />
              <span>Our Mission</span>
            </Link>
          </div>

          <div className="hero__pillars" aria-label="Initial development focus">
            <div className="hero__pillar">
              <span className="hero__pillar-label">Initial Focus</span>
              <span className="hero__pillar-value">Roadside Air-Pollution Intelligence</span>
            </div>
            <div className="hero__pillar">
              <span className="hero__pillar-label">Methodology</span>
              <span className="hero__pillar-value">Statistical Rules First, Then ML</span>
            </div>
            <div className="hero__pillar">
              <span className="hero__pillar-label">Long-Term Horizon</span>
              <span className="hero__pillar-value">Air · Water · Climate · Robotics</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
