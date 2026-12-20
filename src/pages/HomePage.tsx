import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Search, ExternalLink, Compass, BookOpen, Briefcase } from 'lucide-react';
import { dataService } from '../services/dataService';
import { SafeImage } from '../components/SafeImage';

export function HomePage() {
  const navigate = useNavigate();
  const [heroQuery, setHeroQuery] = useState('');

  const careers = dataService.getCareers();
  const courses = dataService.getCourses();
  const internships = dataService.getInternships();
  const skills = dataService.getSkills();

  const featuredCareers = careers.filter((c) => c.featured).slice(0, 4);
  const popularCourses = courses.filter((c) => c.popular).slice(0, 4);
  const latestInternships = internships.slice(0, 3);

  const technicalCount = skills.filter((s) => s.category === 'Technical').length;
  const softCount = skills.filter((s) => s.category === 'Soft Skills').length;
  const prepCount = skills.filter((s) => s.category === 'Placement Preparation').length;

  const handleHeroSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroQuery.trim();
    if (!trimmed) {
      navigate('/careers');
      return;
    }
    navigate(`/careers?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <>
      {/* Hero Section: Balanced 2-Column Split + Metric Strip Below */}
      <section className="cgp-hero">
        <div className="container">
          <div className="row g-4 align-items-stretch">
            <div className="col-12 col-lg-7 d-flex flex-column justify-content-center">
              <span className="cgp-kicker">Welcome to the Career Guidance and Information Portal</span>
              <h1 className="cgp-hero-title">
                Chart your college journey toward a <span className="cgp-hero-accent">confident career</span>
              </h1>
              <p className="cgp-hero-subtitle">
                Explore structured career paths, practical courses, placement preparation resources, and curated
                opportunities designed specifically for college students.
              </p>

              <form onSubmit={handleHeroSearch} className="cgp-hero-search mb-3" role="search" aria-label="Search careers">
                <Search size={18} className="text-secondary ms-2 flex-shrink-0" aria-hidden="true" />
                <input
                  type="search"
                  value={heroQuery}
                  onChange={(e) => setHeroQuery(e.target.value)}
                  placeholder="Search careers (e.g. Data Science, Web, Banking)..."
                  aria-label="Search careers"
                />
                <button type="submit" className="btn-cgp-primary py-2 px-3 flex-shrink-0" style={{ minHeight: 40 }}>
                  Search
                </button>
              </form>

              <div className="d-flex flex-wrap gap-2 mt-1">
                <Link to="/careers" className="btn-cgp-primary">
                  <span>Explore Careers</span>
                  <ArrowRight size={17} aria-hidden="true" />
                </Link>
                <Link to="/courses" className="btn-cgp-secondary">
                  <span>Explore Courses</span>
                </Link>
              </div>
            </div>

            <div className="col-12 col-lg-5">
              <div className="cgp-hero-media">
                <SafeImage
                  src="/src/assets/images/hero_campus_students_1797689635418.jpg"
                  alt="College students collaborating with laptops in a bright modern library"
                  fallbackLabel="Campus Career Hub"
                />
              </div>
            </div>
          </div>

          {/* Full-width 4-column summary strip below hero */}
          <div className="cgp-stat-strip mt-4 mt-lg-5">
            <div className="row g-0">
              <div className="col-6 col-md-3 cgp-stat-cell cgp-stat-cell-1">
                <div className="cgp-stat-value">{careers.length}</div>
                <div className="cgp-stat-label">Career tracks</div>
              </div>
              <div className="col-6 col-md-3 cgp-stat-cell cgp-stat-cell-2">
                <div className="cgp-stat-value">{courses.length}</div>
                <div className="cgp-stat-label">Core courses</div>
              </div>
              <div className="col-6 col-md-3 cgp-stat-cell cgp-stat-cell-3">
                <div className="cgp-stat-value">{skills.length}</div>
                <div className="cgp-stat-label">Guided skills</div>
              </div>
              <div className="col-6 col-md-3 cgp-stat-cell">
                <div className="cgp-stat-value">{dataService.getQuizQuestions().length}</div>
                <div className="cgp-stat-label">Quiz questions</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Careers */}
      <section className="cgp-section">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
            <div>
              <span className="cgp-kicker">Career Paths</span>
              <h2 className="cgp-section-title">Featured careers for graduates</h2>
              <p className="cgp-section-lead">
                Understand qualifications, core technical and soft skills, and recommended learning steps.
              </p>
            </div>
            <Link to="/careers" className="btn-cgp-ghost">
              <span>View all careers</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="row g-4">
            {featuredCareers.map((career) => (
              <div key={career.id} className="col-12 col-md-6 col-lg-3">
                <article className="cgp-card cgp-card-interactive">
                  <div className="cgp-meta">
                    <span className="cgp-meta-accent">{career.category}</span>
                  </div>
                  <h3 className="h5 fw-bold mb-2">{career.title}</h3>
                  <p className="text-secondary small mb-3 flex-grow-1">{career.shortDescription}</p>
                  <p className="cgp-skill-line mb-3">
                    <strong>Key skills:</strong> {career.technicalSkills.slice(0, 3).join(', ')}
                  </p>
                  <Link to={`/careers/${career.id}`} className="btn-cgp-ghost p-0 mt-auto">
                    <span>View details</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Popular Courses */}
      <section className="cgp-section cgp-section-white">
        <div className="container">
          <div className="row g-4 align-items-center mb-4">
            <div className="col-12 col-lg-7">
              <span className="cgp-kicker">Structured Learning</span>
              <h2 className="cgp-section-title">Popular courses to build foundations</h2>
              <p className="cgp-section-lead">
                Beginner-to-intermediate study guides spanning Python, Java, Web Development, Data Structures, Data
                Science, AI, Cybersecurity, and Cloud Computing.
              </p>
            </div>
            <div className="col-12 col-lg-5 d-flex justify-content-lg-end">
              <Link to="/courses" className="btn-cgp-secondary">
                <span>Browse all {courses.length} courses</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="row g-4 align-items-stretch">
            <div className="col-12 col-lg-4">
              <div className="cgp-card p-0 overflow-hidden">
                <div className="h-100" style={{ minHeight: 260 }}>
                  <SafeImage
                    src="/src/assets/images/course_learning_desk_1797689637443.jpg"
                    alt="College student studying programming and notes on a wooden desk"
                    className="w-100 h-100 object-fit-cover"
                    fallbackLabel="Course Learning Library"
                  />
                </div>
              </div>
            </div>
            <div className="col-12 col-lg-8">
              <div className="row g-3 h-100">
                {popularCourses.map((course) => (
                  <div key={course.id} className="col-12 col-sm-6">
                    <article className="cgp-card cgp-card-interactive">
                      <div className="cgp-meta">
                        <span className="cgp-meta-blue">{course.level}</span>
                        <span className="cgp-meta-sep" aria-hidden="true">·</span>
                        <span className="tabular-nums">{course.duration}</span>
                      </div>
                      <h3 className="h5 fw-bold mb-2">{course.name}</h3>
                      <p className="text-secondary small mb-3 flex-grow-1">{course.shortDescription}</p>
                      <Link to={`/courses/${course.id}`} className="btn-cgp-ghost p-0 mt-auto">
                        <span>Course outline</span>
                        <ArrowRight size={15} aria-hidden="true" />
                      </Link>
                    </article>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Latest Internships */}
      <section className="cgp-section">
        <div className="container">
          <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-end gap-3 mb-4">
            <div>
              <span className="cgp-kicker">Opportunities</span>
              <h2 className="cgp-section-title">Latest sample internships</h2>
              <p className="cgp-section-lead">
                Sample entries demonstrating role expectations, qualifications, and deadlines. Each links to trusted
                external job portals.
              </p>
            </div>
            <Link to="/opportunities" className="btn-cgp-ghost">
              <span>Explore jobs & internships</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className="row g-4">
            {latestInternships.map((item) => (
              <div key={item.id} className="col-12 col-md-4">
                <article className="cgp-card cgp-card-interactive">
                  <div className="cgp-meta">
                    <span className="cgp-meta-warn">Sample Entry – not a real vacancy</span>
                  </div>
                  <h3 className="h5 fw-bold mb-1">{item.title}</h3>
                  <div className="cgp-meta mb-2">
                    <span>{item.company}</span>
                    <span className="cgp-meta-sep" aria-hidden="true">·</span>
                    <span>{item.location}</span>
                  </div>
                  <p className="text-secondary small mb-3 flex-grow-1">{item.description}</p>
                  <div className="cgp-meta mb-3 tabular-nums">
                    <span>{item.duration}</span>
                    <span className="cgp-meta-sep" aria-hidden="true">·</span>
                    <span>Deadline: {item.deadline}</span>
                  </div>
                  <a
                    href={item.applicationLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-cgp-secondary w-100 mt-auto"
                  >
                    <span>Visit trusted portal</span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Skill Development & Assessment Quiz CTA */}
      <section className="cgp-section cgp-section-soft">
        <div className="container">
          <div className="row g-4 align-items-stretch">
            <div className="col-12 col-lg-6">
              <div className="cgp-card p-4 h-100">
                <div className="cgp-card-media mb-3" style={{ aspectRatio: '16 / 9' }}>
                  <SafeImage
                    src="/src/assets/images/skills_workshop_team_1797689635206.jpg"
                    alt="University students collaborating during a placement preparation workshop"
                    fallbackLabel="Skill Development Workshop"
                  />
                </div>
                <span className="cgp-kicker">Skill Development</span>
                <h2 className="h3 fw-bold mb-2">Prepare across technical, soft, and placement tracks</h2>
                <p className="text-secondary mb-3">
                  Curated roadmaps and verified free resources covering {technicalCount} technical foundations,{' '}
                  {softCount} soft skills, and {prepCount} placement preparation guides.
                </p>
                <div className="cgp-meta mb-4">
                  <span>Python, Java, C, SQL, DSA</span>
                  <span className="cgp-meta-sep" aria-hidden="true">·</span>
                  <span>Communication & Leadership</span>
                  <span className="cgp-meta-sep" aria-hidden="true">·</span>
                  <span>Aptitude & Interviews</span>
                </div>
                <Link to="/skills" className="btn-cgp-primary mt-auto align-self-start">
                  <span>Explore Skill Hub</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>

            <div className="col-12 col-lg-6 d-flex flex-column gap-4">
              <div className="cgp-card flex-grow-1 justify-content-center p-4">
                <div className="d-flex align-items-center gap-2 mb-2" style={{ color: 'var(--cgp-purple)' }}>
                  <Compass size={22} aria-hidden="true" />
                  <span className="fw-semibold small">Interactive Self-Reflection Tool</span>
                </div>
                <h2 className="h3 fw-bold mb-2">Not sure which path fits you best?</h2>
                <p className="text-secondary mb-4">
                  Complete our 12-question Career Assessment Quiz to receive your top 3 suggested career paths with
                  clear reasoning, recommended skills, and courses. Logged-in students can save attempts to their
                  profile.
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <Link to="/quiz" className="btn-cgp-primary">
                    <span>Take Career Quiz</span>
                    <ArrowRight size={16} aria-hidden="true" />
                  </Link>
                  <Link to="/profile" className="btn-cgp-secondary">
                    <span>View My Profile</span>
                  </Link>
                </div>
              </div>

              <div className="cgp-card p-4">
                <div className="row g-3">
                  <div className="col-12 col-sm-6">
                    <div className="d-flex align-items-start gap-2">
                      <BookOpen size={20} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                      <div>
                        <h3 className="h6 fw-bold mb-1">Verified Learning Links</h3>
                        <p className="small text-secondary mb-0">
                          Points to MDN, Python.org, Dev.java, Kaggle, CS50, OWASP, and more.
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="col-12 col-sm-6">
                    <div className="d-flex align-items-start gap-2">
                      <Briefcase size={20} style={{ color: 'var(--cgp-purple)' }} className="flex-shrink-0 mt-1" aria-hidden="true" />
                      <div>
                        <h3 className="h6 fw-bold mb-1">Placement Ready</h3>
                        <p className="small text-secondary mb-0">
                          Resume checklists, aptitude practice, group discussion tips, and sample listings.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className="cgp-section cgp-section-white">
        <div className="container">
          <div className="row g-4 align-items-center">
            <div className="col-12 col-lg-5">
              <div className="rounded-4 overflow-hidden border" style={{ aspectRatio: '16 / 10' }}>
                <SafeImage
                  src="/src/assets/images/about_university_hall_1797689635332.jpg"
                  alt="Modern sunlit university campus building and walkway"
                  className="w-100 h-100 object-fit-cover"
                  fallbackLabel="Academic Career Support"
                />
              </div>
            </div>
            <div className="col-12 col-lg-7">
              <span className="cgp-kicker">About the Portal</span>
              <h2 className="cgp-section-title">Structured guidance for every stage of college</h2>
              <p className="text-secondary mb-3">
                Choosing a career while juggling coursework and placement deadlines can feel overwhelming. The Career
                Guidance and Information Portal brings together reliable role descriptions, foundational courses, skill
                roadmaps, sample vacancies, and a quick self-assessment in one calm, easy-to-navigate space.
              </p>
              <p className="text-secondary mb-4">
                Built to support students, faculty mentors, placement cells, career counsellors, administrators, and
                visiting employers with transparent, organized information.
              </p>
              <div className="d-flex flex-wrap gap-2">
                <Link to="/about" className="btn-cgp-secondary">
                  <span>Read more about us</span>
                </Link>
                <Link to="/contact" className="btn-cgp-ghost">
                  <span>Contact guidance team</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
