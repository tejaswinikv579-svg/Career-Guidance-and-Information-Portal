import { Link } from 'react-router-dom';
import { GraduationCap, Mail, MapPin, Phone } from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';

export function Footer() {
  const { user } = useAuth();
  if (!user) return null;

  const homePath = getHomePathForRole(user.role);

  return (
    <footer className="cgp-footer">
      <div className="container">
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <Link to={homePath} className="d-inline-flex align-items-center gap-2 text-white fw-bold mb-3">
              <span className="cgp-brand-mark" aria-hidden="true">
                <GraduationCap size={18} />
              </span>
              <span>Career Guidance and Information Portal</span>
            </Link>
            <p className="small mb-3" style={{ color: '#cbd5e1', maxWidth: '38ch' }}>
              A structured resource hub supporting students, the Teacher / Placement Department, and administrators in
              building confident career outcomes.
            </p>
            <div className="d-flex flex-column gap-2 small">
              <span className="d-inline-flex align-items-center gap-2">
                <Mail size={15} aria-hidden="true" />
                <span>guidance@careerportal.edu</span>
              </span>
              <span className="d-inline-flex align-items-center gap-2">
                <Phone size={15} aria-hidden="true" />
                <span className="tabular-nums">+91 80 4000 2410</span>
              </span>
              <span className="d-inline-flex align-items-center gap-2">
                <MapPin size={15} aria-hidden="true" />
                <span>Student Placement & Counselling Center, Academic Block B</span>
              </span>
            </div>
          </div>

          <div className="col-6 col-md-4 col-lg-2">
            <h5>Explore</h5>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li>
                <Link to="/careers">Careers</Link>
              </li>
              <li>
                <Link to="/courses">Courses</Link>
              </li>
              <li>
                <Link to="/opportunities">Jobs & Internships</Link>
              </li>
              <li>
                <Link to="/skills">Skill Development</Link>
              </li>
            </ul>
          </div>

          <div className="col-6 col-md-4 col-lg-3">
            <h5>Workspace</h5>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li>
                <Link to={homePath}>
                  {user.role === 'student'
                    ? 'Student Home'
                    : user.role === 'teacher'
                    ? 'Teacher / Placement Dashboard'
                    : 'Admin Dashboard'}
                </Link>
              </li>
              {user.role === 'student' && (
                <>
                  <li>
                    <Link to="/quiz">Career Assessment Quiz</Link>
                  </li>
                  <li>
                    <Link to="/profile">My Profile & Quiz History</Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          <div className="col-12 col-md-4 col-lg-3">
            <h5>Information</h5>
            <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
              <li>
                <Link to="/about">About Us</Link>
              </li>
              <li>
                <Link to="/contact">Contact & Support</Link>
              </li>
            </ul>
            <p className="small mt-3 mb-0" style={{ color: '#94a3b8' }}>
              Seeded job entries are labeled as sample entries; department listings are labeled &ldquo;Posted by
              Teacher/Placement Cell&rdquo;.
            </p>
          </div>
        </div>

        <div className="cgp-footer-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <span>© 2026 Career Guidance and Information Portal. All rights reserved.</span>
          <span>Local browser database mode · Role-based access enabled</span>
        </div>
      </div>
    </footer>
  );
}
