import React, { useEffect, useRef, useState } from 'react';

const ProjectIcon = ({ index, light }) => {
  const stroke = light ? '#F4EBD9' : '#231B15';
  const variant = index % 3;

  if (variant === 0) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="3" y="4" width="18" height="14" rx="2" stroke={stroke} strokeWidth="2.2" />
        <path d="M8 20H16M12 18V20" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (variant === 1) {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8" stroke={stroke} strokeWidth="2.2" />
        <path d="M12 4V20M4 12H20" stroke={stroke} strokeWidth="2.2" />
      </svg>
    );
  }

  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7L12 3L20 7V17L12 21L4 17V7Z" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M12 12L20 7M12 12L4 7M12 12V21" stroke={stroke} strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
};

const getCardVariantClass = (index) => {
  if (index % 3 === 0) return 'project-card--featured';
  if (index % 3 === 1) return 'project-card--green';
  return 'project-card--parchment';
};

export default function ProjectSection({ projects }) {
  const [selectedProject, setSelectedProject] = useState(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!selectedProject) return;

    closeButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setSelectedProject(null);
      } else if (event.key === 'ArrowRight' && selectedProject.gallery?.length > 1) {
        setSlideIndex((prev) => (prev + 1) % selectedProject.gallery.length);
      } else if (event.key === 'ArrowLeft' && selectedProject.gallery?.length > 1) {
        setSlideIndex((prev) => (prev - 1 + selectedProject.gallery.length) % selectedProject.gallery.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedProject]);

  const openGallery = (project) => {
    setSelectedProject(project);
    setSlideIndex(0);
  };

  const activeSlides = selectedProject?.gallery?.length
    ? selectedProject.gallery
    : selectedProject
      ? [{ image: selectedProject.image, title: selectedProject.name }]
      : [];

  const currentSlide = activeSlides[slideIndex] || activeSlides[0];

  return (
    <section className="retro-section" id="work">
      <div className="retro-container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">
              Selected Works ({projects.length} Projects)
            </span>
            <h2 className="section-heading">Featured Projects</h2>
            <p className="section-lead">
              Enterprise web and mobile platforms built for logistics, education,
              customer operations, e-commerce, and fintech.
            </p>
          </div>
        </div>

        <div className="projects-grid">
          {projects.map((item, index) => {
            const variantClass = getCardVariantClass(index);
            const isGreenCard = variantClass === 'project-card--green';
            const numberLabel = String(index + 1).padStart(2, '0');

            return (
              <article
                className={`project-card ${variantClass}`}
                key={item.name}
              >
                <div className="project-card-top">
                  <span>NO. {numberLabel}</span>
                  <ProjectIcon index={index} light={isGreenCard} />
                </div>

                <div className="project-thumb-wrap">
                  <img
                    src={require(`../assets/projects/${item.image}`)}
                    alt={`${item.name} screenshot`}
                    width="600"
                    height="370"
                    loading="lazy"
                    decoding="async"
                    className="project-thumb"
                  />
                  {item.gallery && item.gallery.length > 1 && (
                    <span className="project-gallery-badge">
                      {item.gallery.length} Screens
                    </span>
                  )}
                </div>

                <div className="project-body">
                  <h3 className="project-title">{item.name}</h3>
                  <p className="project-desc">{item.description}</p>

                  <div className="project-actions">
                    <button
                      type="button"
                      className={`retro-btn retro-btn--sm ${
                        isGreenCard ? 'retro-btn--ghost' : 'retro-btn--primary'
                      }`}
                      onClick={() => openGallery(item)}
                    >
                      View Screens
                    </button>

                    {item.url ? (
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="retro-btn retro-btn--sm retro-btn--ghost"
                      >
                        Visit Live
                      </a>
                    ) : (
                      <span
                        className="font-mono"
                        style={{
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          opacity: 0.85,
                          paddingInline: '6px',
                        }}
                      >
                        Private / Enterprise
                      </span>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {selectedProject && currentSlide && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`${selectedProject.name} project gallery`}
          onClick={() => setSelectedProject(null)}
        >
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3
                  className="font-display"
                  style={{ margin: 0, fontSize: '1.25rem', fontWeight: 900 }}
                >
                  {selectedProject.name}
                </h3>
                <p
                  className="font-mono"
                  style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: 'var(--ink-muted)' }}
                >
                  {currentSlide.title} ({slideIndex + 1} / {activeSlides.length})
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                className="retro-btn retro-btn--ghost retro-btn--sm"
                onClick={() => setSelectedProject(null)}
                aria-label="Close project gallery"
              >
                Close
              </button>
            </div>

            <div className="modal-stage">
              <img
                src={require(`../assets/projects/${currentSlide.image}`)}
                alt={currentSlide.title}
                width="800"
                height="500"
              />
            </div>

            {activeSlides.length > 1 && (
              <div className="modal-controls">
                <button
                  type="button"
                  className="retro-btn retro-btn--ghost retro-btn--sm"
                  onClick={() =>
                    setSlideIndex((prev) => (prev - 1 + activeSlides.length) % activeSlides.length)
                  }
                >
                  Prev
                </button>
                <span className="font-mono" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                  Screen {slideIndex + 1} of {activeSlides.length}
                </span>
                <button
                  type="button"
                  className="retro-btn retro-btn--primary retro-btn--sm"
                  onClick={() => setSlideIndex((prev) => (prev + 1) % activeSlides.length)}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
