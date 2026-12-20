import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { GraduationCap, Menu, X, LogOut, LayoutDashboard, User } from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';
import type { UserRole } from '../types/models';

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  teacher: 'Teacher / Placement',
  admin: 'Admin',
};

export function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  // Navbar renders strictly after login.
  if (!user) return null;

  const closeMenu = () => setMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate('/', { replace: true });
  };

  const homePath = getHomePathForRole(user.role);

  return (
    <header className="cgp-navbar sticky-top">
      <nav className="navbar navbar-expand-lg py-2" aria-label="Main navigation">
        <div className="container d-flex align-items-center justify-content-between gap-3">
          {/* Brand wordmark */}
          <Link to={homePath} className="cgp-brand" onClick={closeMenu}>
            <span className="cgp-brand-mark" aria-hidden="true">
              <GraduationCap size={20} strokeWidth={2.2} />
            </span>
            <span>Career Guidance Portal</span>
          </Link>

          {/* Mobile toggle */}
          <button
            type="button"
            className="navbar-toggler border-0 p-2"
            aria-expanded={menuOpen}
            aria-controls="cgp-nav-menu"
            aria-label="Toggle navigation menu"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className={`collapse navbar-collapse ${menuOpen ? 'show' : ''}`} id="cgp-nav-menu">
            <ul className="navbar-nav mx-lg-auto my-2 my-lg-0 align-items-lg-center">
              {user.role === 'student' && (
                <li className="nav-item">
                  <NavLink to="/home" className="nav-link cgp-nav-link" onClick={closeMenu}>
                    Home
                  </NavLink>
                </li>
              )}

              {user.role === 'teacher' && (
                <li className="nav-item">
                  <NavLink to="/teacher" className="nav-link cgp-nav-link" onClick={closeMenu}>
                    Dashboard
                  </NavLink>
                </li>
              )}

              {user.role === 'admin' && (
                <li className="nav-item">
                  <NavLink to="/admin" className="nav-link cgp-nav-link" onClick={closeMenu}>
                    Dashboard
                  </NavLink>
                </li>
              )}

              <li className="nav-item">
                <NavLink to="/careers" className="nav-link cgp-nav-link" onClick={closeMenu}>
                  Careers
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink to="/courses" className="nav-link cgp-nav-link" onClick={closeMenu}>
                  Courses
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink to="/opportunities" className="nav-link cgp-nav-link" onClick={closeMenu}>
                  Jobs
                </NavLink>
              </li>

              <li className="nav-item">
                <NavLink to="/skills" className="nav-link cgp-nav-link" onClick={closeMenu}>
                  Skills
                </NavLink>
              </li>

              {/* Career Assessment Quiz is strictly for Students only */}
              {user.role === 'student' && (
                <li className="nav-item">
                  <NavLink to="/quiz" className="nav-link cgp-nav-link" onClick={closeMenu}>
                    Quiz
                  </NavLink>
                </li>
              )}

              <li className="nav-item">
                <NavLink to="/about" className="nav-link cgp-nav-link" onClick={closeMenu}>
                  About
                </NavLink>
              </li>

              <li className="nav-item d-lg-none">
                <NavLink to="/contact" className="nav-link cgp-nav-link" onClick={closeMenu}>
                  Contact
                </NavLink>
              </li>
            </ul>

            {/* User identity (name + role) and Logout */}
            <div className="d-flex align-items-center gap-2 pt-2 pt-lg-0 flex-shrink-0">
              <Link
                to={user.role === 'student' ? '/profile' : homePath}
                className="btn-cgp-secondary py-1 px-3"
                style={{ minHeight: 38, fontSize: '0.84rem' }}
                onClick={closeMenu}
                title={`${user.name} (${ROLE_LABELS[user.role]})`}
              >
                {user.role === 'student' ? (
                  <User size={15} aria-hidden="true" />
                ) : (
                  <LayoutDashboard size={15} aria-hidden="true" />
                )}
                <span className="text-truncate" style={{ maxWidth: 165 }}>
                  {user.name} · {ROLE_LABELS[user.role]}
                </span>
              </Link>
              <button
                type="button"
                className="btn-cgp-ghost py-1 px-2"
                onClick={handleLogout}
                style={{ minHeight: 38, fontSize: '0.85rem' }}
              >
                <LogOut size={16} aria-hidden="true" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
