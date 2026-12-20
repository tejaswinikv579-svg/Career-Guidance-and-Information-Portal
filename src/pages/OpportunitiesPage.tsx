import { useMemo, useState } from 'react';
import { ExternalLink, Search, MapPin, Calendar } from 'lucide-react';
import { dataService } from '../services/dataService';
import { EmptyState, InlineNotice } from '../components/FeedbackStates';
import type { UserRole } from '../types/models';

type FilterTab = 'All' | 'Internships' | 'Full-Time' | 'Part-Time' | 'Campus Placement' | 'Interview Link';

interface UnifiedOpportunity {
  id: string;
  title: string;
  company: string;
  qualifications: string;
  skills: string[];
  location: string;
  workMode: string;
  type: Exclude<FilterTab, 'All'>;
  deadline: string;
  applicationLink: string;
  description: string;
  isSampleEntry: boolean;
  createdByRole?: UserRole;
  extraMeta?: string;
}

export function OpportunitiesPage() {
  const [activeTab, setActiveTab] = useState<FilterTab>('All');
  const [query, setQuery] = useState('');

  const jobs = dataService.getJobs();
  const internships = dataService.getInternships();

  const unified = useMemo<UnifiedOpportunity[]>(() => {
    const mappedInternships: UnifiedOpportunity[] = internships.map((item) => ({
      id: item.id,
      title: item.title,
      company: item.company,
      qualifications: item.qualifications,
      skills: item.skills,
      location: item.location,
      workMode: item.workMode,
      type: 'Internships',
      deadline: item.deadline,
      applicationLink: item.applicationLink,
      description: item.description,
      isSampleEntry: item.isSampleEntry,
      createdByRole: item.createdByRole,
      extraMeta: item.duration,
    }));

    const mappedJobs: UnifiedOpportunity[] = jobs.map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      qualifications: job.qualifications,
      skills: job.skills,
      location: job.location,
      workMode: job.workMode,
      type: job.type === 'Internship' ? 'Internships' : job.type,
      deadline: job.deadline,
      applicationLink: job.applicationLink,
      description: job.description,
      isSampleEntry: job.isSampleEntry,
      createdByRole: job.createdByRole,
    }));

    // Show newly posted teacher/admin entries first alongside upcoming deadlines.
    return [...mappedInternships, ...mappedJobs].sort((a, b) => {
      const aTeacher = a.createdByRole === 'teacher' ? 1 : 0;
      const bTeacher = b.createdByRole === 'teacher' ? 1 : 0;
      if (aTeacher !== bTeacher) return bTeacher - aTeacher;
      return a.deadline.localeCompare(b.deadline);
    });
  }, [jobs, internships]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return unified.filter((item) => {
      const matchesTab = activeTab === 'All' || item.type === activeTab;
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.qualifications.toLowerCase().includes(q) ||
        item.skills.some((s) => s.toLowerCase().includes(q));
      return matchesTab && matchesQuery;
    });
  }, [unified, activeTab, query]);

  const tabs: FilterTab[] = [
    'All',
    'Internships',
    'Full-Time',
    'Part-Time',
    'Campus Placement',
    'Interview Link',
  ];

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Jobs & Internships</span>
          <h1 className="cgp-page-title">Opportunities for students & graduates</h1>
          <p className="cgp-section-lead">
            Filter across internships, full-time roles, part-time roles, campus placements, and interview links posted
            by the Teacher / Placement Department.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          <InlineNotice variant="warning" className="mb-4">
            <strong>Notice:</strong> Seeded demo entries are labeled <em>Sample Entry – not a real vacancy</em> and link
            to trusted external platforms (internshala.com, naukri.com, linkedin.com/jobs). Entries labeled{' '}
            <strong>Posted by Teacher/Placement Cell</strong> were added directly from the Teacher / Placement
            Dashboard.
          </InlineNotice>

          <div className="cgp-card p-3 mb-4">
            <div className="row g-3 align-items-center">
              <div className="col-12 col-xl-8">
                <div className="cgp-filter-bar border-0 p-0 bg-transparent" role="tablist" aria-label="Filter opportunities">
                  {tabs.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab}
                      className={`cgp-filter-btn ${activeTab === tab ? 'active' : ''}`}
                      onClick={() => setActiveTab(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-12 col-xl-4">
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
                    placeholder="Search title, company, location, or skill..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search jobs and internships"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="cgp-meta mb-3 tabular-nums">
            <span>
              Showing <strong>{filtered.length}</strong> {filtered.length === 1 ? 'listing' : 'listings'}
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching listings"
              description="Try another tab or clear your search keywords to view all opportunities."
              actionLabel="Reset filters"
              onAction={() => {
                setActiveTab('All');
                setQuery('');
              }}
            />
          ) : (
            <div className="row g-4">
              {filtered.map((item) => (
                <div key={item.id} className="col-12 col-md-6">
                  <article className="cgp-card cgp-card-interactive">
                    <div className="cgp-meta">
                      {item.createdByRole === 'teacher' ? (
                        <span className="cgp-meta-accent">Posted by Teacher/Placement Cell</span>
                      ) : item.isSampleEntry ? (
                        <span className="cgp-meta-warn">Sample Entry – not a real vacancy</span>
                      ) : (
                        <span className="cgp-meta-blue">Portal Listing</span>
                      )}
                      <span className="cgp-meta-sep" aria-hidden="true">·</span>
                      <span className="cgp-meta-blue">{item.type}</span>
                    </div>

                    <h2 className="h5 fw-bold mb-1">{item.title}</h2>
                    <div className="cgp-meta mb-2">
                      <span>{item.company}</span>
                      <span className="cgp-meta-sep" aria-hidden="true">·</span>
                      <span className="d-inline-flex align-items-center gap-1">
                        <MapPin size={13} aria-hidden="true" />
                        <span>
                          {item.location} ({item.workMode})
                        </span>
                      </span>
                    </div>

                    <p className="text-secondary small mb-3">{item.description}</p>

                    <p className="cgp-skill-line mb-1">
                      <strong>Qualifications:</strong> {item.qualifications}
                    </p>
                    <p className="cgp-skill-line mb-3">
                      <strong>Skills:</strong> {item.skills.join(', ')}
                    </p>

                    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 pt-3 border-top mt-auto">
                      <div className="small text-secondary d-inline-flex align-items-center gap-1 tabular-nums">
                        <Calendar size={14} aria-hidden="true" />
                        <span>
                          Deadline: {item.deadline}
                          {item.extraMeta ? ` · ${item.extraMeta}` : ''}
                        </span>
                      </div>
                      <a
                        href={item.applicationLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-cgp-primary py-2 px-3 flex-shrink-0"
                        style={{ minHeight: 38, fontSize: '0.875rem' }}
                      >
                        <span>{item.type === 'Interview Link' ? 'Open Interview Link' : 'Apply on Portal'}</span>
                        <ExternalLink size={14} aria-hidden="true" />
                      </a>
                    </div>
                  </article>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
