import React from 'react';

const SKILL_CATEGORIES = {
  'Frontend & Mobile': ['Javascript', 'ReactJS', 'NextJS', 'ReactNative', 'Swift', 'Tailwind CSS'],
  'Backend & Database': ['PHP', 'Laravel', 'Golang', 'SQL', 'MySQL', 'Redis', 'Rabbit MQ', 'PostgreSQL'],
  'Cloud & Services': ['Firebase', 'Supabase', 'Google Cloud Platform', 'Alibaba'],
  'DevOps & Tools': ['Gitlab', 'Github', 'Linux', 'Jira', 'Grafana', 'Prometheus', 'Jenkins'],
  'AI & Productivity': ['Claude', 'ChatGPT', 'Git Co-Pilot'],
};

export default function SkillSection({ skills }) {
  const getSkill = (name) => skills.find((s) => s.name === name);

  return (
    <div id="skill" style={{ marginTop: '3rem' }}>
      <span className="section-eyebrow">Technical Stack</span>
      <h3
        className="font-display"
        style={{
          fontSize: 'clamp(1.6rem, 3vw, 2.2rem)',
          margin: '0 0 0.5rem 0',
        }}
      >
        Technologies I Use
      </h3>
      <p className="section-lead">
        Tools and frameworks across web, mobile, backend services, cloud infrastructure, and observability.
      </p>

      <div className="skills-grid">
        {Object.keys(SKILL_CATEGORIES).map((category) => (
          <div className="skill-card" key={category}>
            <h4 className="skill-card-title">{category}</h4>
            <div className="skill-pills">
              {SKILL_CATEGORIES[category].map((skillName) => {
                const item = getSkill(skillName);
                if (!item) return null;

                return (
                  <span className="skill-pill" key={item.name}>
                    <img
                      src={require(`../assets/${item.logo}`)}
                      alt=""
                      aria-hidden="true"
                      width="18"
                      height="18"
                      loading="lazy"
                      decoding="async"
                    />
                    <span>{item.name}</span>
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
