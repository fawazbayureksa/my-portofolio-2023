import React from 'react';
import { WORLD_LOCATIONS } from '../data/worldLocations';
import PortfolioPanel from './PortfolioPanel';

function IslandCrestSVG({ size = 26 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <polygon points="18,4 10,18 26,18" fill="#9F7D6E" />
      <polygon points="18,4 14.3,10.5 18,9.2 21.7,10.5" fill="#FFFDF7" />
      <polygon points="4,18 32,18 29,22 7,22" fill="#5CC26B" />
      <polygon points="7,22 29,22 18,33" fill="#8C6B5E" />
      <polygon points="18,22 29,22 18,33" fill="#A88474" />
      <polygon points="11.5,20 14.2,20 13.5,31 11.2,29.5" fill="#38BDF8" />
    </svg>
  );
}

export default function WorldHUD({
  selectedLocation,
  onSelectLocation,
  onOverview,
  onPrev,
  onNext,
  motionPaused,
  onToggleMotion,
  theme = 'day',
  onToggleTheme,
  isReady,
}) {
  const PHASES = ['sunrise', 'day', 'sunset', 'night'];
  const ICONS = { sunrise: 'fa-cloud-sun', day: 'fa-sun', sunset: 'fa-cloud-moon', night: 'fa-moon' };
  const nextPhase = PHASES[(PHASES.indexOf(theme) + 1) % PHASES.length];
  const themeLabel = `Time of day: ${theme}. Switch to ${nextPhase}`;
  const themeButton = (
    <button
      type="button"
      className="wui-btn wui-btn-icon"
      onClick={onToggleTheme}
      aria-label={themeLabel}
      title={themeLabel}
    >
      <i className={`fas ${ICONS[theme] || 'fa-sun'}`} aria-hidden="true" />
    </button>
  );
  const activeIndex = selectedLocation
    ? WORLD_LOCATIONS.findIndex((l) => l.id === selectedLocation.id)
    : -1;
  const cvUrl = `${process.env.PUBLIC_URL || ''}/cv.html`;

  return (
    <>
      {!isReady && (
        <div className="wui-loader" role="status" aria-live="polite">
          <div className="wui-loader-card">
            <div
              className="wui-brand-crest mx-auto mb-3"
              style={{ width: 56, height: 56, borderRadius: 14 }}
            >
              <IslandCrestSVG size={38} />
            </div>
            <p className="wui-heading" style={{ fontSize: '1.3rem', fontWeight: 700, margin: 0 }}>
              Fawwaz Bayureksa
            </p>
            <p style={{ fontSize: '0.86rem', color: 'var(--wui-ink-muted)', margin: '6px 0 0', fontWeight: 600 }}>
              Loading 3D island scene...
            </p>
            <div className="wui-loader-bar">
              <div className="wui-loader-bar-fill" />
            </div>
          </div>
        </div>
      )}

      {!selectedLocation ? (
        <header className="wui-hero-card">
          <div className="wui-brand-row">
            <div className="wui-brand-identity">
              <div className="wui-brand-crest">
                <IslandCrestSVG size={26} />
              </div>
              <div>
                <h1 className="wui-hero-name">Fawwaz Bayureksa</h1>
                <span className="wui-hero-role">Full Stack Developer</span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6 }}>
              {themeButton}
              <button
                type="button"
                className="wui-btn wui-btn-icon"
                onClick={onToggleMotion}
                aria-pressed={motionPaused}
                aria-label={motionPaused ? 'Resume island animation' : 'Pause island animation'}
                title={motionPaused ? 'Resume animation' : 'Pause animation'}
              >
                <i className={`fas ${motionPaused ? 'fa-play' : 'fa-pause'}`} aria-hidden="true" />
              </button>
            </div>
          </div>

          <p className="wui-hero-intro">
            Full stack developer in Jakarta and Makassar with 5+ years shipping web and mobile software for fintech, warehouse operations, and e-commerce.
          </p>

          <div className="wui-hero-actions">
            <button
              type="button"
              className="wui-btn wui-btn-primary"
              onClick={() => onSelectLocation(WORLD_LOCATIONS[0])}
            >
              <i className="fas fa-compass" aria-hidden="true" />
              Start Island Tour
            </button>
            <a
              href={cvUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="wui-btn"
            >
              <i className="fas fa-file-alt" aria-hidden="true" />
              Open Printable CV
            </a>
          </div>

          <p className="wui-hero-hint">
            Drag to orbit · Scroll to zoom · Click any landmark ·{' '}
            <kbd className="wui-kbd">←</kbd> <kbd className="wui-kbd">→</kbd> or{' '}
            <kbd className="wui-kbd">ESC</kbd>
          </p>
        </header>
      ) : (
        <header className="wui-hero-card wui-hero-card--compact">
          <div className="wui-brand-crest" style={{ width: 34, height: 34, borderRadius: 8 }}>
            <IslandCrestSVG size={22} />
          </div>
          <div style={{ lineHeight: 1.15 }}>
            <h1 className="wui-hero-name wui-hero-name--compact">Fawwaz Bayureksa</h1>
            <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--wui-sky)' }}>
              {selectedLocation.name}
            </span>
          </div>
          <button
            type="button"
            className="wui-btn"
            style={{ padding: '6px 12px', fontSize: '0.8rem', marginLeft: 4 }}
            onClick={onOverview}
          >
            Overview
          </button>
          {/* {themeButton} */}
          <button
            type="button"
            className="wui-btn wui-btn-icon"
            onClick={onToggleMotion}
            aria-pressed={motionPaused}
            aria-label={motionPaused ? 'Resume island animation' : 'Pause island animation'}
            title={motionPaused ? 'Resume animation' : 'Pause animation'}
          >
            <i className={`fas ${motionPaused ? 'fa-play' : 'fa-pause'}`} aria-hidden="true" />
          </button>
        </header>
      )}

      <PortfolioPanel
        location={selectedLocation}
        locationIndex={activeIndex}
        totalLocations={WORLD_LOCATIONS.length}
        onClose={onOverview}
        onPrev={onPrev}
        onNext={onNext}
      />

      <nav className="wui-nav" aria-label="Island locations">
        <button
          type="button"
          className={`wui-nav-btn ${!selectedLocation ? 'wui-nav-btn--overview-active' : ''}`}
          onClick={onOverview}
          aria-pressed={!selectedLocation}
        >
          <i className="fas fa-globe-asia" aria-hidden="true" />
          Overview
        </button>

        <div className="wui-nav-divider" aria-hidden="true" />

        <button
          type="button"
          className="wui-nav-btn"
          onClick={onPrev}
          aria-label="Previous location"
          title="Previous location (Left Arrow)"
        >
          ←
        </button>

        <span className="wui-nav-counter" aria-live="polite">
          {activeIndex >= 0 ? `${activeIndex + 1} / ${WORLD_LOCATIONS.length}` : '6 Stops'}
        </span>

        {WORLD_LOCATIONS.map((loc) => {
          const active = selectedLocation?.id === loc.id;
          return (
            <button
              key={loc.id}
              type="button"
              className={`wui-nav-btn ${active ? 'wui-nav-btn--active' : ''}`}
              onClick={() => onSelectLocation(loc)}
              aria-label={loc.name}
              aria-current={active ? 'location' : undefined}
            >
              {loc.shortName || loc.name}
            </button>
          );
        })}

        <button
          type="button"
          className="wui-nav-btn"
          onClick={onNext}
          aria-label="Next location"
          title="Next location (Right Arrow)"
        >
          →
        </button>
      </nav>
    </>
  );
}
