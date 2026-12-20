import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Compass, LogOut, BookOpen, Briefcase } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { EmptyState } from '../components/FeedbackStates';

export function StudentProfilePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  const attempts = dataService.getQuizResultsByUser(user.id);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3">
            <div>
              <span className="cgp-kicker">Student Dashboard</span>
              <h1 className="cgp-page-title mb-1">Welcome, {user.name}</h1>
              <div className="cgp-meta">
                <span>{user.email}</span>
                {user.department && (
                  <>
                    <span className="cgp-meta-sep" aria-hidden="true">·</span>
                    <span>{user.department}</span>
                  </>
                )}
                {user.yearOfStudy && (
                  <>
                    <span className="cgp-meta-sep" aria-hidden="true">·</span>
                    <span>{user.yearOfStudy}</span>
                  </>
                )}
              </div>
            </div>
            <button type="button" className="btn-cgp-secondary" onClick={handleLogout}>
              <LogOut size={16} aria-hidden="true" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          <div className="row g-4 mb-5">
            <div className="col-12 col-md-4">
              <div className="cgp-card">
                <Compass size={22} className="text-primary mb-2" aria-hidden="true" />
                <h2 className="h5 fw-bold mb-1">Career Assessment</h2>
                <p className="small text-secondary mb-3">Take or retake the 12-question interest quiz anytime.</p>
                <Link to="/quiz" className="btn-cgp-primary mt-auto align-self-start">
                  Take Quiz
                </Link>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="cgp-card">
                <BookOpen size={22} style={{ color: 'var(--cgp-purple)' }} className="mb-2" aria-hidden="true" />
                <h2 className="h5 fw-bold mb-1">Courses & Skills</h2>
                <p className="small text-secondary mb-3">Review curated courses and free skill development guides.</p>
                <Link to="/courses" className="btn-cgp-secondary mt-auto align-self-start">
                  Browse Courses
                </Link>
              </div>
            </div>
            <div className="col-12 col-md-4">
              <div className="cgp-card">
                <Briefcase size={22} className="text-primary mb-2" aria-hidden="true" />
                <h2 className="h5 fw-bold mb-1">Jobs & Internships</h2>
                <p className="small text-secondary mb-3">Explore sample listings and trusted external career portals.</p>
                <Link to="/opportunities" className="btn-cgp-secondary mt-auto align-self-start">
                  View Listings
                </Link>
              </div>
            </div>
          </div>

          <h2 className="h4 fw-bold mb-3">Saved Career Quiz Results ({attempts.length})</h2>
          {attempts.length === 0 ? (
            <EmptyState
              title="No quiz attempts saved yet"
              description="Complete the 12-question Career Assessment Quiz to save your top 3 career suggestions here."
              actionLabel="Start Career Quiz"
              onAction={() => navigate('/quiz')}
            />
          ) : (
            <div className="d-flex flex-column gap-3">
              {attempts.map((attempt) => (
                <article key={attempt.id} className="cgp-card">
                  <div className="cgp-meta mb-2 tabular-nums">
                    <span className="cgp-meta-blue">
                      Completed {new Date(attempt.takenAt).toLocaleString()}
                    </span>
                  </div>
                  <div className="row g-3">
                    {attempt.topCareers.map((rec, i) => (
                      <div key={rec.careerId} className="col-12 col-md-4">
                        <div className="p-3 rounded-3 border h-100 d-flex flex-column">
                          <div className="cgp-meta mb-1">
                            <span className="cgp-meta-accent">#{i + 1}</span>
                            <span className="cgp-meta-sep" aria-hidden="true">·</span>
                            <span className="tabular-nums">{rec.matchPercent}% alignment</span>
                          </div>
                          <h3 className="h6 fw-bold mb-1">{rec.careerTitle}</h3>
                          <p className="small text-secondary mb-2 flex-grow-1">{rec.explanation}</p>
                          <Link to={`/careers/${rec.careerId}`} className="small fw-semibold d-inline-flex align-items-center gap-1">
                            <span>View career</span>
                            <ArrowRight size={13} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
