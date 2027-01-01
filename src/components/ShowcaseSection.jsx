import React, { useState } from 'react';

const FILTER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'packages', label: 'Node Packages' },
  { id: 'writing', label: 'Medium Writing' },
  { id: 'more', label: 'Tools & More' },
];

const PackageIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 2L20 6.5V17.5L12 22L4 17.5V6.5L12 2Z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    <path
      d="M12 12L20 6.5M12 12L4 6.5M12 12V22"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

const ArticleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="2.2" />
    <path
      d="M8 8H16M8 12H16M8 16H13"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

const SparkIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 3L14.5 9.5L21 12L14.5 14.5L12 21L9.5 14.5L3 12L9.5 9.5L12 3Z"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export default function ShowcaseSection({
  packages = [],
  articles = [],
  highlights = [],
}) {
  const [activeTab, setActiveTab] = useState('all');
  const [copiedPkg, setCopiedPkg] = useState('');

  const handleCopyCommand = async (pkgName, command) => {
    if (!command) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(command);
        setCopiedPkg(pkgName);
        setTimeout(() => {
          setCopiedPkg((prev) => (prev === pkgName ? '' : prev));
        }, 1800);
      }
    } catch {
      // Clipboard access can be blocked in non-HTTPS contexts; ignore silently.
    }
  };

  const availableTabs = FILTER_TABS.filter((tab) => {
    if (tab.id === 'packages') return packages.length > 0;
    if (tab.id === 'writing') return articles.length > 0;
    if (tab.id === 'more') return highlights.length > 0;
    return true;
  });

  const showPackages = (activeTab === 'all' || activeTab === 'packages') && packages.length > 0;
  const showArticles = (activeTab === 'all' || activeTab === 'writing') && articles.length > 0;
  const showHighlights = (activeTab === 'all' || activeTab === 'more') && highlights.length > 0;

  return (
    <section className="retro-section" id="showcase">
      <div className="retro-container">
        <div className="section-header-row">
          <div>
            <span className="section-eyebrow">Open Source &amp; Writing</span>
            <h2 className="section-heading">Packages, Articles &amp; More</h2>
            <p className="section-lead">
              Published Node.js packages, technical writing on Medium, and reusable engineering resources.
            </p>
          </div>

          <div className="showcase-tabs" role="tablist" aria-label="Filter open source and writing">
            {availableTabs.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`retro-btn retro-btn--sm ${
                    isActive ? 'retro-btn--primary' : 'retro-btn--ghost'
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="showcase-stack">
          {showPackages && (
            <div className="showcase-group">
              <div className="showcase-group-header">
                <span className="showcase-group-title">
                  <PackageIcon />
                  Node Packages (npm)
                </span>
                <span className="font-mono showcase-count">{packages.length} listed</span>
              </div>

              <div className="showcase-grid">
                {packages.map((pkg) => (
                  <article className="showcase-card showcase-card--package" key={pkg.name}>
                    <div className="showcase-card-top">
                      <span className="showcase-kind">NPM PACKAGE</span>
                      {pkg.version && <span className="showcase-badge">{pkg.version}</span>}
                    </div>

                    <h3 className="showcase-card-title">{pkg.name}</h3>
                    <p className="showcase-card-desc">{pkg.description}</p>

                    {pkg.installCmd && (
                      <div className="npm-install-box">
                        <code className="npm-install-code">$ {pkg.installCmd}</code>
                        <button
                          type="button"
                          className="npm-copy-btn"
                          onClick={() => handleCopyCommand(pkg.name, pkg.installCmd)}
                          aria-label={`Copy install command for ${pkg.name}`}
                        >
                          {copiedPkg === pkg.name ? 'Copied' : 'Copy'}
                        </button>
                      </div>
                    )}

                    {pkg.tags?.length > 0 && (
                      <div className="showcase-tags">
                        {pkg.tags.map((tag) => (
                          <span className="showcase-tag" key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="showcase-card-actions">
                      {pkg.npmUrl && (
                        <a
                          href={pkg.npmUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="retro-btn retro-btn--sm retro-btn--primary"
                        >
                          View on npm
                        </a>
                      )}
                      {pkg.repoUrl && (
                        <a
                          href={pkg.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="retro-btn retro-btn--sm retro-btn--ghost"
                        >
                          GitHub Repo
                        </a>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {showArticles && (
            <div className="showcase-group">
              <div className="showcase-group-header">
                <span className="showcase-group-title">
                  <ArticleIcon />
                  Medium Blog &amp; Writing
                </span>
                <span className="font-mono showcase-count">{articles.length} articles</span>
              </div>

              <div className="showcase-grid">
                {articles.map((article) => (
                  <article className="showcase-card showcase-card--article" key={article.title}>
                    <div className="showcase-card-top">
                      <span className="showcase-kind">MEDIUM</span>
                      <span className="showcase-meta">
                        {[article.date, article.readTime].filter(Boolean).join(' · ')}
                      </span>
                    </div>

                    <h3 className="showcase-card-title">{article.title}</h3>
                    <p className="showcase-card-desc">{article.summary}</p>

                    {article.tags?.length > 0 && (
                      <div className="showcase-tags">
                        {article.tags.map((tag) => (
                          <span className="showcase-tag showcase-tag--light" key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="showcase-card-actions">
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="retro-btn retro-btn--sm retro-btn--ghost"
                      >
                        Read on Medium
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {showHighlights && (
            <div className="showcase-group">
              <div className="showcase-group-header">
                <span className="showcase-group-title">
                  <SparkIcon />
                  Tools, Snippets &amp; More
                </span>
                <span className="font-mono showcase-count">{highlights.length} items</span>
              </div>

              <div className="showcase-grid">
                {highlights.map((item) => (
                  <article className="showcase-card" key={item.title}>
                    <div className="showcase-card-top">
                      <span className="showcase-kind">{item.kind}</span>
                    </div>

                    <h3 className="showcase-card-title">{item.title}</h3>
                    <p className="showcase-card-desc">{item.description}</p>

                    <div className="showcase-card-actions">
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="retro-btn retro-btn--sm retro-btn--ghost"
                      >
                        {item.ctaLabel || 'Open Resource'}
                      </a>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
