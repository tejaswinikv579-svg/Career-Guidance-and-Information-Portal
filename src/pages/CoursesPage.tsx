import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';
import { dataService } from '../services/dataService';
import { EmptyState } from '../components/FeedbackStates';

export function CoursesPage() {
  const [query, setQuery] = useState('');
  const [levelFilter, setLevelFilter] = useState<'All' | 'Beginner' | 'Intermediate' | 'Advanced'>('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const courses = dataService.getCourses();

  const categories = useMemo(
    () => Array.from(new Set(courses.map((c) => c.category))).sort(),
    [courses]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return courses.filter((course) => {
      const matchesLevel = levelFilter === 'All' || course.level === levelFilter;
      const matchesCategory = categoryFilter === 'All' || course.category === categoryFilter;
      const matchesQuery =
        !q ||
        course.name.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.shortDescription.toLowerCase().includes(q) ||
        course.skillsCovered.some((s) => s.toLowerCase().includes(q));
      return matchesLevel && matchesCategory && matchesQuery;
    });
  }, [courses, query, levelFilter, categoryFilter]);

  const resetFilters = () => {
    setQuery('');
    setLevelFilter('All');
    setCategoryFilter('All');
  };

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Course Directory</span>
          <h1 className="cgp-page-title">Courses & study tracks</h1>
          <p className="cgp-section-lead">
            Explore foundational courses in Python, Java, Web Development, DSA, Data Science, AI, Cybersecurity, and
            Cloud Computing with eligibility, duration, and certification guidance.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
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
                    placeholder="Search courses or skills..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    aria-label="Search courses"
                  />
                </div>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <select
                  className="form-select"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                >
                  <option value="All">All Subjects</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-12 col-sm-6 col-lg-2">
                <select
                  className="form-select"
                  value={levelFilter}
                  onChange={(e) => setLevelFilter(e.target.value as typeof levelFilter)}
                  aria-label="Filter by level"
                >
                  <option value="All">All Levels</option>
                  <option value="Beginner">Beginner</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Advanced">Advanced</option>
                </select>
              </div>
              <div className="col-12 col-lg-2">
                <button type="button" className="btn-cgp-secondary w-100" onClick={resetFilters}>
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="cgp-meta mb-3 tabular-nums">
            <span>
              Showing <strong>{filtered.length}</strong> of {courses.length} courses
            </span>
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              title="No matching courses found"
              description="Try clearing the search query or selecting a different subject or difficulty level."
              actionLabel="Show all courses"
              onAction={resetFilters}
            />
          ) : (
            <div className="row g-4">
              {filtered.map((course) => (
                <div key={course.id} className="col-12 col-md-6 col-lg-4">
                  <article className="cgp-card cgp-card-interactive">
                    <div className="cgp-meta">
                      <span className="cgp-meta-blue">{course.category}</span>
                      <span className="cgp-meta-sep" aria-hidden="true">·</span>
                      <span>{course.level}</span>
                      <span className="cgp-meta-sep" aria-hidden="true">·</span>
                      <span className="tabular-nums">{course.duration}</span>
                    </div>
                    {course.createdByRole === 'teacher' && (
                      <div className="small fw-semibold mb-1" style={{ color: 'var(--cgp-purple)' }}>
                        Posted by Teacher/Placement Cell
                      </div>
                    )}
                    <h2 className="h5 fw-bold mb-2">{course.name}</h2>
                    <p className="text-secondary small mb-3 flex-grow-1">{course.shortDescription}</p>
                    <p className="cgp-skill-line mb-3">
                      <strong>Covers:</strong> {course.skillsCovered.slice(0, 3).join(', ')}
                    </p>
                    <Link to={`/courses/${course.id}`} className="btn-cgp-secondary w-100 mt-auto">
                      <span>View Course Details</span>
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
