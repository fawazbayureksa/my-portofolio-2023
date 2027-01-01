import React, { useEffect, useState } from 'react';
import astronotImg from '../assets/astronot.png';

const NAV_ITEMS = [
  { label: 'Home', href: '#home' },
  { label: 'Work', href: '#work' },
  { label: 'Showcase', href: '#showcase' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

const SOCIAL_ITEMS = [
  { label: 'GitHub', href: 'https://github.com/fawazbayureksa/' },
  { label: 'GitLab', href: 'https://gitlab.com/fawazbayureksa' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/fawwaz-bayureksa-406b891a3/' },
  { label: 'X (Twitter)', href: 'https://twitter.com/FawazBayureksa' },
];

const Template = ({ children }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  return (
    <div className="retro-shell">
      {/* Subtle fixed paper-grain SVG overlay */}
      <svg className="paper-grain" aria-hidden="true">
        <filter id="retro-paper-noise">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.8"
            numOctaves="3"
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#retro-paper-noise)" />
      </svg>

      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="retro-header">
        <div className="retro-container retro-nav-bar">
          <a href="#home" className="brand-link" aria-label="Fawwaz Bayureksa home">
            <img
              src={astronotImg}
              alt=""
              aria-hidden="true"
              width="32"
              height="32"
              style={{ objectFit: 'contain' }}
            />
            <span className="brand-wordmark">Fawwaz Bayureksa</span>
          </a>

          <nav aria-label="Primary navigation">
            <ul className="nav-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className="nav-link">
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="nav-actions">
            <a
              href="#contact"
              className="retro-btn retro-btn--primary retro-btn--sm nav-cta-desktop"
            >
              Get in Touch
            </a>

            <button
              type="button"
              className="retro-btn retro-btn--ghost retro-btn--sm menu-toggle"
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M3 5H17M3 10H17M3 15H17"
                  stroke="#231B15"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
              Menu
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div
          className="mobile-drawer-backdrop"
          onClick={() => setMenuOpen(false)}
        >
          <div
            id="mobile-nav-drawer"
            className="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer-header">
              <span className="font-mono" style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                NAVIGATION
              </span>
              <button
                type="button"
                className="retro-btn retro-btn--ghost retro-btn--sm"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                Close
              </button>
            </div>

            <ul className="mobile-drawer-links">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    className="mobile-drawer-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span>{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>

            <a
              href="#contact"
              className="retro-btn retro-btn--primary"
              onClick={() => setMenuOpen(false)}
            >
              Get in Touch
            </a>
          </div>
        </div>
      )}

      <main id="main-content">{children}</main>

      <footer className="retro-footer">
        <div className="retro-container">
          <div className="footer-top">
            <div className="footer-bio">
              <div className="brand-wordmark" style={{ marginBottom: '0.5rem' }}>
                Fawwaz Bayureksa
              </div>
              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
                Full Stack Developer based in Jakarta and Makassar, Indonesia. Building
                enterprise web and mobile applications with React.js, React Native,
                Laravel, and Golang.
              </p>
            </div>

            <div className="footer-links-group">
              <div>
                <h2 className="footer-col-title">Sections</h2>
                <ul className="footer-link-list">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.href}>
                      <a href={item.href} className="footer-link">
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="footer-col-title">Connect</h2>
                <ul className="footer-link-list">
                  {SOCIAL_ITEMS.map((item) => (
                    <li key={item.href}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="footer-link"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© 2027 Fawwaz Bayureksa</span>
            <span>Jakarta &amp; Makassar, Indonesia</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Template;
