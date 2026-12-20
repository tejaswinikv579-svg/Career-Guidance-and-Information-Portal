import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Briefcase, GraduationCap, Compass } from 'lucide-react';
import { dataService } from '../services/dataService';
import { useAuth } from '../context/AuthContext';
import { EmptyState } from '../components/FeedbackStates';
import { SafeImage } from '../components/SafeImage';

export function CareerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const career = id ? dataService.getCareerById(id) : undefined;
  const allCourses = dataService.getCourses();

  if (!career) {
    return (
      <div className="container py-5">
        <EmptyState
          title="Career path not found"
          description="This career entry may have been removed or the link may be incorrect."
          actionLabel="Back to Careers"
          onAction={() => navigate('/careers')}
        />
      </div>
    );
  }

  const recommendedCourses = allCourses.filter((c) => career.recommendedCourseIds.includes(c.id));

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <Link to="/careers" className="btn-cgp-ghost p-0 mb-3">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Careers</span>
          </Link>
          <div className="row g-4 align-items-center">
            <div className="col-12 col-lg-8">
              <div className="cgp-meta mb-2">
                <span className="cgp-meta-accent">{career.category}</span>
                {career.featured && (
                  <>
                    <span className="cgp-meta-sep" aria-hidden="true">·</span>
                    <span className="cgp-meta-blue">Featured Track</span>
                  </>
                )}
              </div>
              <h1 className="cgp-page-title">{career.title}</h1>
              <p className="cgp-section-lead">{career.description}</p>
            </div>
            <div className="col-12 col-lg-4">
              <div className="rounded-4 overflow-hidden border" style={{ aspectRatio: '4 / 3' }}>
                <SafeImage
                  src="/src/assets/images/career_tech_workspace_1797689636187.jpg"
                  alt={`${career.title} study and career environment`}
                  className="w-100 h-100 object-fit-cover"
                  fallbackLabel={career.category}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          <div className="row g-4">
            <div className="col-12 col-lg-8 d-flex flex-column gap-4">
              {/* Qualification */}
              <div className="cgp-card">
                <div className="d-flex align-items-center gap-2 mb-2 text-primary">
                  <GraduationCap size={20} aria-hidden="true" />
                  <h2 className="h5 fw-bold mb-0">Required Qualification</h2>
                </div>
                <p className="mb-0 text-secondary">{career.qualification}</p>
              </div>

              {/* Technical & Soft Skills */}
              <div className="cgp-card">
                <h2 className="h5 fw-bold mb-3">Skills Required</h2>
                <div className="row g-4">
                  <div className="col-12 col-md-6">
                    <h3 className="h6 fw-semibold mb-2" style={{ color: 'var(--cgp-blue-dark)' }}>
                      Technical Skills
                    </h3>
                    <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                      {career.technicalSkills.map((skill) => (
                        <li key={skill} className="d-flex align-items-start gap-2 small text-secondary">
                          <CheckCircle2 size={16} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                          <span>{skill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="col-12 col-md-6">
                    <h3 className="h6 fw-semibold mb-2" style={{ color: 'var(--cgp-purple)' }}>
                      Soft Skills
                    </h3>
                    <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
                      {career.softSkills.map((skill) => (
                        <li key={skill} className="d-flex align-items-start gap-2 small text-secondary">
                          <CheckCircle2
                            size={16}
                            style={{ color: 'var(--cgp-purple)' }}
                            className="flex-shrink-0 mt-1"
                            aria-hidden="true"
                          />
                          <span>{skill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Recommended Learning Path */}
              <div className="cgp-card">
                <h2 className="h5 fw-bold mb-3">Recommended Learning Path</h2>
                <ol className="list-unstyled d-flex flex-column gap-3 mb-0">
                  {career.learningPath.map((step, index) => (
                    <li key={step} className="d-flex align-items-start gap-3">
                      <span
                        className="font-mono-data fw-semibold rounded-2 d-inline-flex align-items-center justify-content-center flex-shrink-0"
                        style={{
                          width: 30,
                          height: 30,
                          backgroundColor: 'var(--cgp-surface-lavender)',
                          color: 'var(--cgp-purple)',
                          fontSize: '0.85rem',
                        }}
                      >
                        {index + 1}
                      </span>
                      <span className="text-secondary pt-1">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Sidebar */}
            <div className="col-12 col-lg-4 d-flex flex-column gap-4">
              <div className="cgp-card">
                <div className="d-flex align-items-center gap-2 mb-2" style={{ color: 'var(--cgp-purple)' }}>
                  <Briefcase size={19} aria-hidden="true" />
                  <h2 className="h5 fw-bold mb-0">Job Opportunities</h2>
                </div>
                <ul className="list-unstyled d-flex flex-column gap-2 mb-3">
                  {career.opportunities.map((opp) => (
                    <li key={opp} className="py-2 border-bottom small fw-medium">
                      {opp}
                    </li>
                  ))}
                </ul>
                <p className="small text-secondary mb-0">
                  <strong>Outlook:</strong> {career.averageGrowthOutlook}
                </p>
              </div>

              {recommendedCourses.length > 0 && (
                <div className="cgp-card">
                  <h2 className="h5 fw-bold mb-3">Recommended Courses</h2>
                  <div className="d-flex flex-column gap-3">
                    {recommendedCourses.map((course) => (
                      <div key={course.id} className="pb-3 border-bottom">
                        <div className="cgp-meta mb-1">
                          <span className="cgp-meta-blue">{course.level}</span>
                          <span className="cgp-meta-sep" aria-hidden="true">·</span>
                          <span className="tabular-nums">{course.duration}</span>
                        </div>
                        <Link to={`/courses/${course.id}`} className="fw-semibold d-inline-flex align-items-center gap-1">
                          <span>{course.name}</span>
                          <ArrowRight size={14} aria-hidden="true" />
                        </Link>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {user?.role === 'student' && (
                <div className="cgp-card-lavender">
                  <div className="d-flex align-items-center gap-2 mb-2" style={{ color: 'var(--cgp-purple)' }}>
                    <Compass size={20} aria-hidden="true" />
                    <h3 className="h6 fw-bold mb-0">Check your fit</h3>
                  </div>
                  <p className="small text-secondary mb-3">
                    Not sure if {career.title} matches your interests? Take our 12-question assessment quiz for tailored
                    suggestions.
                  </p>
                  <Link to="/quiz" className="btn-cgp-primary w-100">
                    Take Career Quiz
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
