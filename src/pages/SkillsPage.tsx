import { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { dataService } from '../services/dataService';
import type { SkillCategory } from '../types/models';
import { EmptyState } from '../components/FeedbackStates';

type SkillFilter = 'All' | SkillCategory;

export function SkillsPage() {
  const [activeCategory, setActiveCategory] = useState<SkillFilter>('All');
  const [query, setQuery] = useState('');

  const skills = dataService.getSkills();
  const resources = dataService.getLearningResources();

  const resourceMap = useMemo(() => {
    const map = new Map<string, (typeof resources)[number]>();
    resources.forEach((r) => map.set(r.id, r));
    return map;
  }, [resources]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return skills.filter((skill) => {
      const matchesCat = activeCategory === 'All' || skill.category === activeCategory;
      const matchesQuery =
        !q ||
        skill.name.toLowerCase().includes(q) ||
        skill.description.toLowerCase().includes(q) ||
        skill.keyTopics.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [skills, activeCategory, query]);

  const categories: SkillFilter[] = ['All', 'Technical', 'Soft Skills', 'Placement Preparation'];

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Skill Development Hub</span>
          <h1 className="cgp-page-title">Build job-ready skills step by step</h1>
          <p className="cgp-section-lead">
            Organized into Technical foundations, Soft Skills, and Placement Preparation — each paired with trusted,
            free learning links.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          <div className="cgp-card p-3 mb-4">
            <div className="row g-3 align-items-center">
              <div className="col-12 col-lg-7">
                <div className="cgp-filter-bar border-0 p-0 bg-transparent" role="tablist" aria-label="Skill categories">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      role="tab"
                      aria-selected={activeCategory === cat}
                      className={`cgp-filter-btn ${activeCategory === cat ? 'active' : ''}`}
                      onClick={() => setActiveCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-12 col-lg-5">
                <div className="position-relative">
                  <Search
                    size={17}
                    className="position-absolute top-50 translate-middle-y text-secondary"
                    style={{ left: 14 }}
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    className="form-control ps-5"
                    placeholder="Search skills or topics (e.g. SQL, Resume)..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search skills"
                  />
                </div>
              </div>
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching skills found"
              description="Try a different keyword or select All categories."
              actionLabel="Show all skills"
              onAction={() => {
                setActiveCategory('All');
                setQuery('');
              }}
            />
          ) : (
            <div className="row g-4">
              {filtered.map((skill) => {
                const linkedResources = skill.resourceIds
                  .map((rid) => resourceMap.get(rid))
                  .filter((r): r is NonNullable<typeof r> => Boolean(r));

                return (
                  <div key={skill.id} className="col-12 col-md-6 col-lg-4">
                    <article className="cgp-card cgp-card-interactive">
                      <div className="cgp-meta">
                        <span className="cgp-meta-accent">{skill.category}</span>
                      </div>
                      <h2 className="h5 fw-bold mb-2">{skill.name}</h2>
                      <p className="text-secondary small mb-3">{skill.description}</p>
                      <p className="cgp-skill-line mb-3">
                        <strong>Key topics:</strong> {skill.keyTopics.join(' · ')}
                      </p>

                      <div className="pt-3 border-top mt-auto">
                        <div className="small fw-semibold mb-2 text-secondary">Learning resources</div>
                        <div className="d-flex flex-column gap-2">
                          {linkedResources.map((res) => (
                            <a
                              key={res.id}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="small fw-semibold d-inline-flex align-items-center justify-content-between gap-2 py-1"
                            >
                              <span>
                                {res.title}{' '}
                                <span className="text-secondary fw-normal">({res.provider})</span>
                              </span>
                              <ExternalLink size={14} className="flex-shrink-0" aria-hidden="true" />
                            </a>
                          ))}
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          )}

          {/* Extra curated library of all resources (reflects Admin CRUD changes live) */}
          <div className="mt-5 pt-4 border-top">
            <span className="cgp-kicker">Complete Resource Directory</span>
            <h2 className="cgp-section-title mb-3">All learning resources</h2>
            <div className="cgp-card p-0 overflow-hidden">
              <div className="table-responsive">
                <table className="table cgp-table mb-0">
                  <thead>
                    <tr>
                      <th>Resource</th>
                      <th>Provider</th>
                      <th>Category</th>
                      <th>Format</th>
                      <th className="text-end">Link</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resources.map((res) => (
                      <tr key={res.id}>
                        <td>
                          <div className="fw-semibold">{res.title}</div>
                          <div className="small text-secondary">{res.description}</div>
                        </td>
                        <td className="text-nowrap">{res.provider}</td>
                        <td className="text-nowrap">{res.category}</td>
                        <td className="text-nowrap">{res.format}</td>
                        <td className="text-end">
                          <a
                            href={res.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-cgp-ghost py-1 px-2"
                          >
                            <span>Visit</span>
                            <ExternalLink size={14} aria-hidden="true" />
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
