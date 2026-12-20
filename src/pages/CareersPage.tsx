import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { dataService } from '../services/dataService';
import { CAREER_CATEGORIES } from '../data/seedData';
import { EmptyState } from '../components/FeedbackStates';

export function CareersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') ?? '';
  const initialCategory = searchParams.get('category') ?? 'All';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);

  const careers = dataService.getCareers();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return careers.filter((career) => {
      const matchesCategory = selectedCategory === 'All' || career.category === selectedCategory;
      const matchesQuery =
        !q ||
        career.title.toLowerCase().includes(q) ||
        career.category.toLowerCase().includes(q) ||
        career.shortDescription.toLowerCase().includes(q) ||
        career.technicalSkills.some((s) => s.toLowerCase().includes(q)) ||
        career.opportunities.some((o) => o.toLowerCase().includes(q));
      return matchesCategory && matchesQuery;
    });
  }, [careers, query, selectedCategory]);

  const handleCategoryChange = (cat: string) => {
    setSelectedCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setQuery('');
    handleCategoryChange('All');
    setSearchParams({}, { replace: true });
  };

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Career Explorer</span>
          <h1 className="cgp-page-title">Explore career paths</h1>
          <p className="cgp-section-lead">
            Compare qualifications, technical and soft skills, job roles, and recommended learning steps across 9 major
            student career categories.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          {/* Search + Category Dropdown/Buttons */}
          <div className="cgp-card p-3 mb-4">
            <div className="row g-3 align-items-center">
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
                    placeholder="Search by title, skill, or role..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search careers"
                  />
                </div>
              </div>
              <div className="col-12 col-sm-8 col-lg-5">
                <select
                  className="form-select"
                  value={selectedCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  aria-label="Filter by career category"
                >
                  <option value="All">All Categories ({careers.length})</option>
                  {CAREER_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-sm-4 col-lg-2 d-flex justify-content-sm-end">
                <button type="button" className="btn-cgp-secondary w-100" onClick={resetFilters}>
                  Reset
                </button>
              </div>
            </div>

            <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
              {['All', ...CAREER_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`cgp-filter-btn ${selectedCategory === cat ? 'active' : ''}`}
                  onClick={() => handleCategoryChange(cat)}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="cgp-meta mb-3 tabular-nums">
            <span>
              Showing <strong>{filtered.length}</strong> of {careers.length} career tracks
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching careers found"
              description="Try broadening your search keywords or selecting a different career category."
              actionLabel="Show all careers"
              onAction={resetFilters}
            />
          ) : (
            <div className="row g-4">
              {filtered.map((career) => (
                <div key={career.id} className="col-12 col-md-6 col-lg-4">
                  <article className="cgp-card cgp-card-interactive">
                    <div className="cgp-meta">
                      <span className="cgp-meta-accent">{career.category}</span>
                    </div>
                    <h2 className="h5 fw-bold mb-2">{career.title}</h2>
                    <p className="text-secondary small mb-3 flex-grow-1">{career.shortDescription}</p>
                    <p className="cgp-skill-line mb-2">
                      <strong>Qualification:</strong> {career.qualification}
                    </p>
                    <p className="cgp-skill-line mb-3">
                      <strong>Technical skills:</strong> {career.technicalSkills.slice(0, 4).join(', ')}
                    </p>
                    <Link to={`/careers/${career.id}`} className="btn-cgp-secondary w-100 mt-auto">
                      <span>View Career Details</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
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
