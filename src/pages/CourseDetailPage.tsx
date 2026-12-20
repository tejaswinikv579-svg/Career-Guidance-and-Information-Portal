import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Award, Clock, Users, CheckCircle2 } from 'lucide-react';
import { dataService } from '../services/dataService';
import { EmptyState } from '../components/FeedbackStates';

export function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const course = id ? dataService.getCourseById(id) : undefined;
  const resources = dataService.getLearningResources();

  if (!course) {
    return (
      <div className="container py-5">
        <EmptyState
          title="Course not found"
          description="This course entry may have been removed or the URL is incorrect."
          actionLabel="Back to Courses"
          onAction={() => navigate('/courses')}
        />
      </div>
    );
  }

  const courseResources = resources.filter((r) => course.learningResourceIds.includes(r.id));

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <Link to="/courses" className="btn-cgp-ghost p-0 mb-3">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Courses</span>
          </Link>
          <div className="cgp-meta mb-2">
            <span className="cgp-meta-blue">{course.category}</span>
            <span className="cgp-meta-sep" aria-hidden="true">·</span>
            <span>{course.level}</span>
            <span className="cgp-meta-sep" aria-hidden="true">·</span>
            <span className="tabular-nums">{course.duration}</span>
            {course.createdByRole === 'teacher' && (
              <>
                <span className="cgp-meta-sep" aria-hidden="true">·</span>
                <span className="cgp-meta-accent">Posted by Teacher/Placement Cell</span>
              </>
            )}
          </div>
          <h1 className="cgp-page-title">{course.name}</h1>
          <p className="cgp-section-lead">{course.description}</p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          <div className="row g-4">
            <div className="col-12 col-lg-8 d-flex flex-column gap-4">
              <div className="cgp-card">
                <h2 className="h5 fw-bold mb-3">Skills Covered</h2>
                <div className="row g-2">
                  {course.skillsCovered.map((skill) => (
                    <div key={skill} className="col-12 col-sm-6">
                      <div className="d-flex align-items-start gap-2 small text-secondary py-1">
                        <CheckCircle2 size={16} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                        <span>{skill}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="cgp-card">
                <h2 className="h5 fw-bold mb-3">Recommended Learning Resources</h2>
                {course.learningResourceLink && (
                  <div className="pb-3 mb-3 border-bottom d-flex flex-column flex-sm-row justify-content-between gap-2">
                    <div>
                      <div className="cgp-meta mb-1">
                        <span className="cgp-meta-accent">Direct Resource Link</span>
                      </div>
                      <h3 className="h6 fw-bold mb-1">{course.name} — Learning Material</h3>
                      <p className="small text-secondary mb-0">{course.learningResourceLink}</p>
                    </div>
                    <a
                      href={course.learningResourceLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-cgp-primary align-self-start flex-shrink-0 py-2 px-3"
                    >
                      <span>Open Link</span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </div>
                )}
                {courseResources.length === 0 && !course.learningResourceLink ? (
                  <p className="text-secondary small mb-0">
                    Visit the <Link to="/skills">Skill Development Hub</Link> for curated documentation and tutorials.
                  </p>
                ) : (
                  <div className="d-flex flex-column gap-3">
                    {courseResources.map((res) => (
                      <div key={res.id} className="pb-3 border-bottom d-flex flex-column flex-sm-row justify-content-between gap-2">
                        <div>
                          <div className="cgp-meta mb-1">
                            <span className="cgp-meta-accent">{res.provider}</span>
                            <span className="cgp-meta-sep" aria-hidden="true">·</span>
                            <span>{res.format}</span>
                          </div>
                          <h3 className="h6 fw-bold mb-1">{res.title}</h3>
                          <p className="small text-secondary mb-0">{res.description}</p>
                        </div>
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-cgp-secondary align-self-start flex-shrink-0"
                        >
                          <span>Open</span>
                          <ExternalLink size={14} aria-hidden="true" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="col-12 col-lg-4 d-flex flex-column gap-4">
              <div className="cgp-card">
                <h2 className="h5 fw-bold mb-3">Course Overview</h2>
                <div className="d-flex flex-column gap-3 small">
                  <div className="d-flex align-items-start gap-2">
                    <Clock size={17} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <div className="fw-semibold">Duration</div>
                      <div className="text-secondary tabular-nums">{course.duration}</div>
                    </div>
                  </div>
                  <div className="d-flex align-items-start gap-2">
                    <Users size={17} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <div className="fw-semibold">Eligibility</div>
                      <div className="text-secondary">{course.eligibility}</div>
                    </div>
                  </div>
                  <div className="d-flex align-items-start gap-2">
                    <Award size={17} style={{ color: 'var(--cgp-purple)' }} className="flex-shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <div className="fw-semibold">Certification Info</div>
                      <div className="text-secondary">{course.certificationInfo}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="cgp-card-lavender">
                <h3 className="h6 fw-bold mb-2">Provider Source</h3>
                <p className="small text-secondary mb-3">{course.provider}</p>
                <Link to="/skills" className="btn-cgp-primary w-100">
                  Browse Skill Resources
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
