import React, { useState } from 'react';
import Template from '../components/Template';
import {
  projects,
  skill,
  nodePackages,
  mediumArticles,
  otherHighlights,
} from './helpers/constant';
import myPict from '../assets/pict_02_26_opt.jpg';
import webMobileIcon from '../assets/icon/web_mobile.png';
import backendIcon from '../assets/icon/backend.png';
// import cloudIcon from '../assets/icon/cloud.png';
import enterpriseIcon from '../assets/icon/enterprise.png';
import ProjectSection from '../components/ProjectSection';
import ShowcaseSection from '../components/ShowcaseSection';
import SkillSection from '../components/SkillSection';

const FOCUS_PRINCIPLES = [
  {
    title: 'Web & Mobile Apps',
    desc: 'Responsive interfaces in React.js, Next.js, React Native, and Swift.',
    icon: webMobileIcon,
  },
  {
    title: 'Backend & APIs',
    desc: 'Reliable services with PHP, Laravel, Golang, PostgreSQL, and Redis.',
    icon: backendIcon,
  },
  {
    title: 'Cloud & DevOps',
    desc: 'CI/CD pipelines, GCP, Grafana, Prometheus, and Jenkins monitoring.',
    icon: backendIcon,
  },
  {
    title: 'Enterprise Scale',
    desc: 'Multi-tenant architecture and production systems for fintech teams.',
    icon: enterpriseIcon,
  },
];

const EDUCATION_HISTORY = [
  { period: '2015 - 2018', major: 'Accounting', school: 'SMK NEGERI 1 GOWA' },
  { period: '2018 - 2021', major: 'Informatics Management', school: 'POLITEKNIK LP3I MAKASSAR' },
];

const EXPERIENCE_HISTORY = [
  {
    period: 'April 2022 - December 2022',
    role: 'Frontend & Mobile Developer',
    company: 'PT TEKINDO SOLUSI INDONESIA',
  },
  {
    period: 'January 2023 - Present',
    role: 'Senior Full Stack Developer',
    company: 'PT ABADI SEJAHTERA FINANSINDO',
  },
  {
    period: '2026 - Present',
    role: 'Freelance Full Stack Developer',
    company: 'Open Collaboration and new opportunities',
  },
];

const FAQS = [
  {
    question: 'Who is Fawwaz Bayureksa?',
    answer:
      'Fawwaz Bayureksa is a full stack developer from Indonesia with more than five years of experience building enterprise web and mobile applications. He wrote his first code in 2018 during his first semester of college, sparking his programming journey after taking the Algorithms and Programming (Algoritma dan Pemrograman) course. He currently works as a Senior Full Stack Developer at PT Abadi Sejahtera Finansindo in the fintech industry.',
  },
  {
    question: 'Where is Fawwaz Bayureksa based?',
    answer:
      'Fawwaz Bayureksa is based in Jakarta and Makassar, Indonesia. He is open to remote collaboration and new opportunities anywhere.',
  },
  {
    question: 'What technologies does Fawwaz Bayureksa use?',
    answer:
      'He works with JavaScript, React.js, React Native, Next.js, Swift, PHP, Laravel, Golang, SQL, MySQL, PostgreSQL, Redis, RabbitMQ, Firebase, Supabase, Google Cloud Platform, and DevOps tools such as GitLab, GitHub, Jenkins, Grafana, and Prometheus.',
  },
  {
    question: 'What kind of projects has Fawwaz Bayureksa built?',
    answer:
      'He has 70+ project repositories on GitHub, and his featured portfolio includes a warehouse management system, a school quality management platform, a multi-tenant customer service platform called OmniCare, a personal finance app for iOS, Android, and web, an e-commerce and auction platform, and fintech marketing and landing pages.',
  },
  {
    question: 'How can I contact Fawwaz Bayureksa?',
    answer:
      'You can reach him by email at fawwazbayureksa@gmail.com, by WhatsApp at +6282394418669, or through LinkedIn, GitHub, GitLab, and X (Twitter).',
  },
];

const FocusShape = ({ icon }) => (
  <img
    src={icon}
    alt=""
    aria-hidden="true"
    width="62"
    height="62"
    loading="lazy"
    decoding="async"
    style={{ flexShrink: 0, objectFit: 'contain' }}
  />
);

const Home = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [formStatus, setFormStatus] = useState('');

  const handleFormSubmit = (event) => {
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      event.preventDefault();
      setFormStatus('Please enter a valid email address.');
      return;
    }

    if (trimmedMessage.length < 5) {
      event.preventDefault();
      setFormStatus('Please enter a short message (at least 5 characters).');
      return;
    }

    setFormStatus('Opening submission confirmation in a new tab.');
  };

  return (
    <Template>
      <section className="hero-section" id="home">
        <div className="retro-container hero-grid">
          <div>
            <p className="hero-role-line">
              Full Stack Developer | Jakarta &amp; Makassar
            </p>

            <h1 className="hero-title">Fawwaz Bayureksa</h1>

            <p className="hero-intro">
              I build enterprise web and mobile applications with React.js, React Native,
              Laravel, and Golang for teams in fintech and operations.
            </p>

            <div className="hero-actions">
              <a href="#contact" className="retro-btn retro-btn--primary">
                Get in Touch
              </a>

              <a
                href="https://www.cake.me/pdf/s--LNBPb6lnn_yDud59N3Yq6w--/B0VyzJ.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="retro-btn retro-btn--ghost"
              >
                Download CV
              </a>
            </div>

            <div className="hero-meta-row">
              <span className="meta-pill">5+ Years Experience</span>
              <span className="meta-pill">8+ Projects Delivered</span>
              <a
                href="https://github.com/fawazbayureksa/?tab=repositories"
                target="_blank"
                rel="noopener noreferrer"
                className="meta-pill"
              >
                70+ GitHub Repos
              </a>
            </div>
          </div>

          <aside className="specimen-card" aria-label="Developer profile card">
            <div className="specimen-header">
              <span>EDITION 2026</span>
              <span>FINTECH &amp; ENTERPRISE</span>
            </div>

            <div className="specimen-canvas">
              <svg
                className="specimen-sunburst"
                viewBox="0 0 260 260"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="130"
                  cy="130"
                  r="116"
                  stroke="#231B15"
                  strokeWidth="2"
                  strokeDasharray="6 6"
                />
                <circle
                  cx="130"
                  cy="130"
                  r="94"
                  stroke="#B83A2D"
                  strokeWidth="2.5"
                />
                <circle
                  cx="130"
                  cy="130"
                  r="72"
                  stroke="#4E6851"
                  strokeWidth="2"
                />
              </svg>

              <div className="specimen-photo-wrap">
                <img
                  src={myPict}
                  alt="Fawwaz Bayureksa, full stack developer based in Jakarta and Makassar, Indonesia"
                  className="specimen-photo"
                  width="210"
                  height="250"
                  fetchPriority="high"
                  decoding="async"
                />
              </div>
            </div>

            <div className="specimen-strip">
              <span className="specimen-chip specimen-chip--red">REACT / NEXT</span>
              <span className="specimen-chip specimen-chip--green">LARAVEL / GO</span>
              <span className="specimen-chip specimen-chip--parchment">MOBILE</span>
            </div>
          </aside>
        </div>
      </section>

      <section className="focus-ribbon" aria-label="Core engineering focus">
        <div className="retro-container focus-grid">
          {FOCUS_PRINCIPLES.map((item) => (
            <div className="focus-item" key={item.title}>
              <FocusShape icon={item.icon} />
              <div>
                <h2 className="focus-title">{item.title}</h2>
                <p className="focus-desc">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <ProjectSection projects={projects} />

      <ShowcaseSection
        packages={nodePackages}
        articles={mediumArticles}
        highlights={otherHighlights}
      />

      <section className="retro-section" id="about">
        <div className="retro-container">
          <span className="section-eyebrow">Background</span>
          <h2 className="section-heading">About, Experience &amp; Stack</h2>
          <p className="section-lead" style={{ marginBottom: '2rem' }}>
            I hold an Associate&apos;s degree in Informatics Management and currently work
            as a Senior Full Stack Developer in the fintech industry.
          </p>

          <div className="about-grid">
            <div className="retro-panel">
              <h3 className="font-display" style={{ margin: '0 0 0.75rem 0', fontSize: '1.5rem' }}>
                Professional Experience
              </h3>
              <div className="timeline-list">
                {EXPERIENCE_HISTORY.map((exp) => (
                  <div className="timeline-item" key={`${exp.period}-${exp.role}`}>
                    <p className="timeline-period">{exp.period}</p>
                    <h4 className="timeline-role">{exp.role}</h4>
                    <p className="timeline-org">{exp.company}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="retro-panel retro-panel--green">
              <h3
                className="font-display"
                style={{ margin: '0 0 0.75rem 0', fontSize: '1.5rem', color: 'var(--accent-green-ink)' }}
              >
                Education &amp; Bio
              </h3>
              <p style={{ margin: '0 0 1.25rem 0', fontSize: '0.96rem' }}>
                Based in Jakarta &amp; Makassar, Indonesia. I wrote my first code in 2018
                and have since delivered production web and mobile software across logistics,
                education, customer support, e-commerce, and fintech.
              </p>

              <div className="timeline-list">
                {EDUCATION_HISTORY.map((edu) => (
                  <div className="timeline-item" key={edu.period}>
                    <p className="timeline-period">{edu.period}</p>
                    <h4 className="timeline-role">{edu.major}</h4>
                    <p className="timeline-org">{edu.school}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <SkillSection skills={skill} />

          <div id="faq" style={{ marginTop: '3.25rem' }}>
            <span className="section-eyebrow">Questions &amp; Answers</span>
            <h3
              className="font-display"
              style={{ fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', margin: '0 0 0.5rem 0' }}
            >
              Frequently Asked Questions
            </h3>

            <div className="faq-list">
              {FAQS.map((faq) => (
                <details className="faq-item" key={faq.question}>
                  <summary className="faq-summary">
                    <span>{faq.question}</span>
                    <span className="font-mono" aria-hidden="true">+</span>
                  </summary>
                  <p className="faq-answer">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="retro-section" id="contact">
        <div className="retro-container">
          <div className="contact-banner">
            <svg
              className="contact-circle-accent"
              viewBox="0 0 240 240"
              fill="none"
              aria-hidden="true"
            >
              <circle
                cx="120"
                cy="120"
                r="105"
                stroke="#F4EBD9"
                strokeWidth="3"
                strokeDasharray="10 10"
              />
              <circle
                cx="120"
                cy="120"
                r="70"
                stroke="#DCC9A9"
                strokeWidth="2.5"
                strokeDasharray="6 8"
              />
            </svg>

            <div className="contact-grid">
              <div>
                <span
                  className="section-eyebrow"
                  style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--ink)' }}
                >
                  Open for Collaboration
                </span>
                <h2 className="contact-heading">Discuss your next web or mobile project.</h2>
                <p className="contact-copy">
                  Available for full stack consulting, enterprise web and mobile builds,
                  and remote engineering opportunities.
                </p>

                <div className="contact-direct-list">
                  <a
                    href="mailto:fawwazbayureksa@gmail.com"
                    className="contact-direct-link"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" strokeWidth="2.2" />
                      <path d="M4 7L12 13L20 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
                    </svg>
                    fawwazbayureksa@gmail.com
                  </a>

                  <a
                    href="https://wa.me/6282394418669"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="contact-direct-link"
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path
                        d="M5 4H9L11 9L8.5 10.5C9.6 12.8 11.2 14.4 13.5 15.5L15 13L20 15V19C20 20.1 19.1 21 18 21C10.8 21 3 13.2 3 6C3 4.9 3.9 4 5 4Z"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                    +6282394418669 (WhatsApp)
                  </a>
                </div>
              </div>

              <div className="contact-form-card">
                <form
                  action="https://docs.google.com/forms/u/0/d/e/1FAIpQLSfepvjX1lcQbWGmnqlSVKcW3tTU4YlCilNGmrKHZDO2TC3ukw/formResponse"
                  target="_blank"
                  method="post"
                  onSubmit={handleFormSubmit}
                  noValidate
                >
                  <div className="form-group">
                    <label htmlFor="contact-email" className="form-label">
                      Your Email
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      name="entry.178149943"
                      className="form-input"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label htmlFor="contact-message" className="form-label">
                      Message
                    </label>
                    <textarea
                      id="contact-message"
                      name="entry.315198414"
                      className="form-input form-textarea"
                      placeholder="Tell me about your project or role..."
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" name="submit" className="retro-btn retro-btn--primary">
                    Send Message
                  </button>

                  <div className="form-status" role="status" aria-live="polite">
                    {formStatus}
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Template>
  );
};

export default Home;
