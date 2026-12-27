import React, { useEffect, useState } from 'react';
import { PORTFOLIO_DATA } from '../data/portfolioData';

const cvUrl = `${process.env.PUBLIC_URL || ''}/cv.html`;

function ProfileView() {
  const { profile } = PORTFOLIO_DATA;
  return (
    <div className="wui-stack">
      <div className="wui-card wui-card--featured" style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
        <img
          src={profile.avatar}
          alt={profile.name}
          width={58}
          height={58}
          style={{
            width: 58,
            height: 58,
            borderRadius: '50%',
            objectFit: 'cover',
            border: '2.5px solid var(--wui-orange-border)',
            flexShrink: 0,
          }}
        />
        <div>
          <div className="wui-heading" style={{ fontSize: '1.08rem', fontWeight: 700 }}>
            {profile.name}
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--wui-ink-muted)', fontWeight: 600 }}>
            <i className="fas fa-map-marker-alt mr-1" style={{ color: 'var(--wui-terracotta)' }} aria-hidden="true" />
            {profile.location}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {profile.roles.map((role) => (
          <span key={role} className="wui-tag wui-tag--meadow">
            {role}
          </span>
        ))}
      </div>

      <p style={{ fontSize: '0.88rem', color: 'var(--wui-ink)', lineHeight: 1.58, margin: 0 }}>
        {profile.bio}
      </p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, alignItems: 'center' }}>
        {profile.stats.map((s) =>
          s.href ? (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className="wui-tag wui-tag--sky"
            >
              {s.label}
              <i className="fas fa-external-link-alt ml-1" style={{ fontSize: '0.68rem' }} aria-hidden="true" />
            </a>
          ) : (
            <span key={s.label} className="wui-tag">
              {s.label}
            </span>
          )
        )}
      </div>

      <div style={{ paddingTop: 4 }}>
        <a
          href={cvUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="wui-btn wui-btn-primary"
          style={{ width: '100%' }}
        >
          <i className="fas fa-file-alt" aria-hidden="true" />
          Open Printable CV
        </a>
      </div>
    </div>
  );
}

function ExperienceView() {
  return (
    <div className="wui-stack">
      {PORTFOLIO_DATA.experience.map((item, idx) => (
        <article
          key={`${item.company}-${item.period}`}
          className={`wui-card ${idx === 0 ? 'wui-card--featured' : ''}`}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              marginBottom: 4,
            }}
          >
            <span className="wui-kicker" style={{ color: 'var(--wui-terracotta)' }}>
              <i className="fas fa-calendar-alt" aria-hidden="true" />
              {item.period}
            </span>
            {idx === 0 && <span className="wui-tag wui-tag--meadow">Current Role</span>}
          </div>
          <h3 className="wui-heading" style={{ fontSize: '1.02rem', fontWeight: 700, margin: 0 }}>
            {item.position}
          </h3>
          <div style={{ fontSize: '0.83rem', fontWeight: 700, color: 'var(--wui-ink-muted)', marginBottom: 8 }}>
            {item.company}
          </div>
          <ul
            style={{
              margin: '0 0 10px',
              paddingLeft: 18,
              fontSize: '0.85rem',
              color: 'var(--wui-ink)',
              lineHeight: 1.5,
            }}
          >
            {item.responsibilities.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {item.technologies.map((tech) => (
              <span key={tech} className="wui-tag">
                {tech}
              </span>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}

function ProjectsView() {
  const projects = PORTFOLIO_DATA.projects;
  const [activeIdx, setActiveIdx] = useState(0);
  const [shotIdx, setShotIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  if (!projects || projects.length === 0) {
    return (
      <div className="wui-card">
        <p style={{ fontSize: '0.86rem', color: 'var(--wui-ink-muted)', margin: 0 }}>
          No project entries are listed yet. Check GitHub in the Contact section for public repositories.
        </p>
      </div>
    );
  }

  const project = projects[activeIdx] || projects[0];
  const currentShot = project.gallery?.[shotIdx] || project.gallery?.[0] || null;

  const selectProject = (idx) => {
    setActiveIdx(idx);
    setShotIdx(0);
    setImgFailed(false);
  };

  const changeShot = (nextIdx) => {
    setShotIdx(nextIdx);
    setImgFailed(false);
  };

  const activeTabId = `wui-project-tab-${activeIdx}`;
  const panelId = 'wui-project-tabpanel';

  return (
    <div className="wui-stack">
      <div role="tablist" aria-label="Selected projects" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {projects.map((p, idx) => {
          const active = idx === activeIdx;
          return (
            <button
              key={p.name}
              id={`wui-project-tab-${idx}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={panelId}
              onClick={() => selectProject(idx)}
              className={`wui-tab-btn ${active ? 'wui-tab-btn--active' : ''}`}
            >
              {p.name.replace(/ \(.*\)$/, '')}
            </button>
          );
        })}
      </div>

      <article
        id={panelId}
        role="tabpanel"
        aria-labelledby={activeTabId}
        className="wui-card wui-card--featured"
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 8,
            marginBottom: 10,
          }}
        >
          <h3 className="wui-heading" style={{ fontSize: '1.04rem', fontWeight: 700, margin: 0 }}>
            {project.name}
          </h3>
          {project.url && (
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              className="wui-btn"
              style={{ padding: '6px 12px', fontSize: '0.78rem', flexShrink: 0 }}
            >
              Open Live Site
              <i className="fas fa-external-link-alt" style={{ fontSize: '0.68rem' }} aria-hidden="true" />
            </a>
          )}
        </div>

        <div style={{ marginBottom: 10 }}>
          {currentShot && !imgFailed ? (
            <img
              src={currentShot.image}
              alt={currentShot.title}
              width={640}
              height={360}
              onError={() => setImgFailed(true)}
              className="wui-shot-frame"
            />
          ) : (
            <div className="wui-shot-empty" role="status">
              Preview screenshot unavailable for this project view.
            </div>
          )}

          {currentShot && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 7,
                gap: 8,
              }}
            >
              <span style={{ fontSize: '0.79rem', fontWeight: 600, color: 'var(--wui-ink-muted)' }}>
                {currentShot.title} ({shotIdx + 1}/{project.gallery.length})
              </span>
              {project.gallery.length > 1 && (
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="wui-btn wui-btn-icon"
                    onClick={() =>
                      changeShot((shotIdx - 1 + project.gallery.length) % project.gallery.length)
                    }
                    aria-label="Previous project screenshot"
                  >
                    ‹
                  </button>
                  <button
                    type="button"
                    className="wui-btn wui-btn-icon"
                    onClick={() => changeShot((shotIdx + 1) % project.gallery.length)}
                    aria-label="Next project screenshot"
                  >
                    ›
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <p style={{ fontSize: '0.86rem', color: 'var(--wui-ink)', lineHeight: 1.55, margin: '0 0 8px' }}>
          {project.overview}
        </p>

        <div style={{ fontSize: '0.82rem', color: 'var(--wui-ink-muted)', marginBottom: 9 }}>
          <strong style={{ color: 'var(--wui-ink)' }}>Role:</strong> {project.contribution}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {project.techStack.map((t) => (
            <span key={t} className="wui-tag wui-tag--sky">
              {t}
            </span>
          ))}
        </div>
      </article>
    </div>
  );
}

const SKILL_ICONS = {
  'Frontend Development': 'fas fa-laptop-code',
  'Backend Development': 'fas fa-server',
  'Mobile Development': 'fas fa-mobile-alt',
  'Database & Infrastructure': 'fas fa-database',
  'Tools & Workflow': 'fas fa-tools',
};

function SkillsView() {
  return (
    <div className="wui-stack">
      {PORTFOLIO_DATA.skills.map((group) => (
        <section key={group.category} className="wui-card">
          <h3 className="wui-kicker" style={{ color: 'var(--wui-grass)', margin: '0 0 8px' }}>
            <i className={SKILL_ICONS[group.category] || 'fas fa-layer-group'} aria-hidden="true" />
            {group.category}
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {group.items.map((tech) => (
              <span key={tech} className="wui-tag">
                {tech}
              </span>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function EducationView() {
  const { items, certificationsNote } = PORTFOLIO_DATA.education;
  return (
    <div className="wui-stack">
      {items.map((edu) => (
        <article key={edu.institution} className="wui-card">
          <div className="wui-kicker" style={{ color: 'var(--wui-terracotta)', marginBottom: 3 }}>
            <i className="fas fa-graduation-cap" aria-hidden="true" />
            {edu.period}
          </div>
          <h3 className="wui-heading" style={{ fontSize: '1.02rem', fontWeight: 700, margin: 0 }}>
            {edu.institution}
          </h3>
          <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--wui-ink-muted)', marginTop: 2 }}>
            {edu.degree}
          </div>
        </article>
      ))}
      <p style={{ fontSize: '0.82rem', color: 'var(--wui-ink-muted)', margin: '2px 0 0', fontWeight: 600 }}>
        <i className="fas fa-award mr-1" style={{ color: 'var(--wui-orange-border)' }} aria-hidden="true" />
        {certificationsNote}
      </p>
    </div>
  );
}

function ContactView() {
  const { summary, links } = PORTFOLIO_DATA.contact;
  return (
    <div className="wui-stack">
      <p style={{ fontSize: '0.87rem', color: 'var(--wui-ink)', lineHeight: 1.55, margin: 0 }}>
        {summary}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {links.map((link) => (
          <a
            key={link.label}
            href={link.href}
            target={link.href.startsWith('mailto:') ? undefined : '_blank'}
            rel={link.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
            className="wui-link-card"
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9, fontWeight: 700, fontSize: '0.88rem' }}>
              <i className={link.icon} style={{ color: 'var(--wui-sky)', width: 16, textAlign: 'center' }} aria-hidden="true" />
              {link.label}
            </span>
            <span style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--wui-ink-muted)' }}>
              {link.value}
            </span>
          </a>
        ))}
      </div>

      <a
        href={cvUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="wui-btn wui-btn-primary"
        style={{ width: '100%', marginTop: 2 }}
      >
        <i className="fas fa-file-alt" aria-hidden="true" />
        Open Printable CV
      </a>
    </div>
  );
}

const VIEW_BY_LOCATION = {
  profile: ProfileView,
  experience: ExperienceView,
  projects: ProjectsView,
  skills: SkillsView,
  education: EducationView,
  contact: ContactView,
};

export default function PortfolioPanel({
  location,
  locationIndex = 0,
  totalLocations = 6,
  onClose,
  onPrev,
  onNext,
}) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    setEntered(false);
    const id = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(id);
  }, [location?.id]);

  if (!location) return null;

  const SectionView = VIEW_BY_LOCATION[location.id];

  return (
    <aside
      className="wui-panel"
      aria-label={location.name}
      style={{
        transform: entered ? 'translateY(0)' : 'translateY(12px)',
        opacity: entered ? 1 : 0,
      }}
    >
      <div className="wui-panel-accent-bar" style={{ backgroundColor: location.accent }} />

      <div className="wui-panel-header">
        <div>
          <div className="wui-kicker">
            {location.category} · {locationIndex + 1} of {totalLocations}
          </div>
          <h2 className="wui-panel-title">{location.name}</h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="wui-btn wui-btn-icon"
            onClick={onPrev}
            aria-label="Previous location"
            title="Previous location"
          >
            ←
          </button>
          <button
            type="button"
            className="wui-btn wui-btn-icon"
            onClick={onNext}
            aria-label="Next location"
            title="Next location"
          >
            →
          </button>
          <button
            type="button"
            className="wui-btn wui-btn-timber"
            onClick={onClose}
            aria-label="Return to island overview"
          >
            Overview
          </button>
        </div>
      </div>

      <div className="wui-panel-body">
        {SectionView ? (
          <SectionView />
        ) : (
          <p style={{ fontSize: '0.88rem', color: 'var(--wui-ink)', margin: 0 }}>
            {location.placeholderBody}
          </p>
        )}
      </div>
    </aside>
  );
}
