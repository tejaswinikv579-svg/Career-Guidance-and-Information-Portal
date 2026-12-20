import { Link } from 'react-router-dom';
import { ArrowRight, GraduationCap, Briefcase, ShieldCheck } from 'lucide-react';
import { SafeImage } from '../components/SafeImage';

const STAKEHOLDERS = [
  {
    icon: GraduationCap,
    title: 'Students',
    description:
      'Explore career tracks, browse courses and teacher-posted job/interview links, build technical and soft skills, take the Career Assessment Quiz, and save their quiz results.',
  },
  {
    icon: Briefcase,
    title: 'Teachers / Placement Department',
    description:
      'Publish and manage jobs, campus placement drives, interview links, and curated courses directly from the Placement Dashboard after administrator approval.',
  },
  {
    icon: ShieldCheck,
    title: 'Admin (Management)',
    description:
      'Oversee the entire portal: approve or reject Teacher / Placement registrations, manage all users, careers, courses, jobs, internships, learning resources, and student inquiries.',
  },
];

export function AboutPage() {
  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">About Us</span>
          <h1 className="cgp-page-title">Helping students turn curiosity into clarity</h1>
          <p className="cgp-section-lead">
            The Career Guidance and Information Portal brings together structured career exploration, courses,
            placement preparation, and verified department updates in one clear workspace.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          <div className="row g-4 align-items-center mb-5">
            <div className="col-12 col-lg-6">
              <div className="rounded-4 overflow-hidden border" style={{ aspectRatio: '16 / 10' }}>
                <SafeImage
                  src="/src/assets/images/about_university_hall_1797689635332.jpg"
                  alt="Modern university campus academic hall"
                  className="w-100 h-100 object-fit-cover"
                  fallbackLabel="University Career Portal"
                />
              </div>
            </div>
            <div className="col-12 col-lg-6">
              <h2 className="h3 fw-bold mb-3">Purpose</h2>
              <p className="text-secondary mb-3">
                Many college students encounter fragmented advice scattered across social media and outdated brochures.
                Our purpose is to provide one role-based, structured portal where students can understand modern career
                categories, discover verified free courses, and act on opportunities shared directly by their placement
                department.
              </p>
              <h2 className="h3 fw-bold mb-2">Objective</h2>
              <p className="text-secondary mb-0">
                To simplify career exploration, promote foundational technical and soft-skill literacy, streamline
                campus placement communication between faculty and students, and keep guidance resources accurate under
                central administration.
              </p>
            </div>
          </div>

          {/* Key Benefits */}
          <div className="cgp-card-lavender p-4 mb-5">
            <h2 className="h4 fw-bold mb-3">Key Benefits</h2>
            <div className="row g-4">
              <div className="col-12 col-md-4">
                <h3 className="h6 fw-bold mb-1">Clarity Across 9 Career Tracks</h3>
                <p className="small text-secondary mb-0">
                  Side-by-side details covering qualifications, skills, real job roles, and ordered learning paths.
                </p>
              </div>
              <div className="col-12 col-md-4">
                <h3 className="h6 fw-bold mb-1">Live Placement Cell Updates</h3>
                <p className="small text-secondary mb-0">
                  Approved teachers post interview links, campus drives, and courses directly for students.
                </p>
              </div>
              <div className="col-12 col-md-4">
                <h3 className="h6 fw-bold mb-1">Guided Student Self-Assessment</h3>
                <p className="small text-secondary mb-0">
                  A transparent 12-question interest quiz exclusively for students with saved attempt history.
                </p>
              </div>
            </div>
          </div>

          {/* Stakeholders */}
          <div className="mb-4">
            <span className="cgp-kicker">Stakeholders</span>
            <h2 className="cgp-section-title">Who uses this portal</h2>
          </div>
          <div className="row g-4 mb-5">
            {STAKEHOLDERS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="col-12 col-md-4">
                  <div className="cgp-card">
                    <div
                      className="mb-3 d-inline-flex align-items-center justify-content-center rounded-3"
                      style={{
                        width: 44,
                        height: 44,
                        backgroundColor: 'var(--cgp-surface-blue)',
                        color: 'var(--cgp-blue)',
                      }}
                    >
                      <Icon size={20} aria-hidden="true" />
                    </div>
                    <h3 className="h5 fw-bold mb-2">{item.title}</h3>
                    <p className="small text-secondary mb-0">{item.description}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="cgp-card p-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div>
              <h2 className="h5 fw-bold mb-1">Have questions or suggestions for the portal?</h2>
              <p className="small text-secondary mb-0">
                Reach out to the placement and guidance team using our contact form.
              </p>
            </div>
            <Link to="/contact" className="btn-cgp-primary flex-shrink-0">
              <span>Contact Us</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
