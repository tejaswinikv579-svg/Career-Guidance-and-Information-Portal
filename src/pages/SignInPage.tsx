import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, KeyRound, ShieldCheck, Briefcase } from 'lucide-react';
import { useAuth, getHomePathForRole } from '../context/AuthContext';
import type { UserRole } from '../types/models';
import { InlineNotice } from '../components/FeedbackStates';

export function SignInPage() {
  const navigate = useNavigate();
  const { login, signInWithGoogle } = useAuth();

  const [role, setRole] = useState<UserRole>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setErrors({});
    setSubmitting(true);
    try {
      const res = await signInWithGoogle(role);
      if (!res.ok || !res.user) {
        setFormError(res.error ?? 'Google sign-in could not be completed.');
      } else {
        navigate(getHomePathForRole(res.user.role), { replace: true });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (targetRole: UserRole) => {
    setRole(targetRole);
    setErrors({});
    setFormError(null);
    if (targetRole === 'admin') {
      setEmail('admin@portal.com');
      setPassword('Admin@123');
    } else if (targetRole === 'teacher') {
      setEmail('teacher@portal.com');
      setPassword('Teacher@123');
    } else {
      setEmail('student@portal.com');
      setPassword('Student@123');
    }
  };

  const validate = (): boolean => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) {
      next.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Please enter your password.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await login(email.trim(), password, role);
      if (!res.ok || !res.user) {
        setFormError(res.error ?? 'Unable to sign in.');
      } else {
        navigate(getHomePathForRole(res.user.role), { replace: true });
      }
    } catch (err) {
      console.error('Login error:', err);
      setFormError('An unexpected error occurred while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column justify-content-center py-4 py-md-5" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f3f5ff 55%, #f7f9fc 100%)' }}>
      <div className="container" style={{ maxWidth: 1020 }}>
        {/* Clean brand mark above sign-in card */}
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center gap-2 mb-2">
            <span className="cgp-brand-mark" aria-hidden="true">
              <GraduationCap size={20} strokeWidth={2.2} />
            </span>
            <span className="font-display fw-bold fs-4 text-dark">Career Guidance and Information Portal</span>
          </div>
          <p className="text-secondary small mb-0">
            Sign in with Google for cloud sync or use a demo account to explore by role.
          </p>
        </div>

        <div className="row g-4 align-items-stretch">
          {/* Sign-In Form */}
          <div className="col-12 col-lg-7">
            <div className="cgp-card p-4 p-md-5">
              <h1 className="h3 fw-bold mb-1">Sign In</h1>
              <p className="text-secondary small mb-4">Select your role and continue with Google or your email credentials.</p>

              {/* Role selector */}
              <div className="mb-4">
                <label className="form-label d-block mb-2">Select Role</label>
                <div className="cgp-filter-bar" role="tablist" aria-label="User role selector">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === 'student'}
                    className={`cgp-filter-btn flex-fill ${role === 'student' ? 'active' : ''}`}
                    onClick={() => {
                      setRole('student');
                      setFormError(null);
                    }}
                  >
                    Student
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === 'teacher'}
                    className={`cgp-filter-btn flex-fill ${role === 'teacher' ? 'active' : ''}`}
                    onClick={() => {
                      setRole('teacher');
                      setFormError(null);
                    }}
                  >
                    Teacher-Placement
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={role === 'admin'}
                    className={`cgp-filter-btn flex-fill ${role === 'admin' ? 'active' : ''}`}
                    onClick={() => {
                      setRole('admin');
                      setFormError(null);
                    }}
                  >
                    Admin
                  </button>
                </div>
              </div>

              {formError && (
                <InlineNotice variant="danger" className="mb-3">
                  {formError}
                </InlineNotice>
              )}

              <button
                type="button"
                className="btn-cgp-secondary w-100 mb-3"
                onClick={handleGoogleSignIn}
                disabled={submitting}
              >
                <span className="fw-bold" aria-hidden="true">G</span>
                <span>Continue with Google (Cloud Sync)</span>
              </button>

              <div className="d-flex align-items-center gap-3 my-3">
                <hr className="flex-grow-1 m-0" style={{ borderColor: 'var(--cgp-border)' }} />
                <span className="small text-secondary">or sign in with local account</span>
                <hr className="flex-grow-1 m-0" style={{ borderColor: 'var(--cgp-border)' }} />
              </div>

              <form onSubmit={handleSubmit} noValidate>
                <div className="mb-3">
                  <label htmlFor="signin-email" className="form-label">
                    Email Address
                  </label>
                  <input
                    id="signin-email"
                    type="email"
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                    }}
                    placeholder={
                      role === 'admin'
                        ? 'admin@portal.com'
                        : role === 'teacher'
                        ? 'teacher@portal.com'
                        : 'student@portal.com'
                    }
                    autoComplete="email"
                  />
                  {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>

                <div className="mb-4">
                  <label htmlFor="signin-password" className="form-label">
                    Password
                  </label>
                  <input
                    id="signin-password"
                    type="password"
                    className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password) setErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  {errors.password && <div className="invalid-feedback">{errors.password}</div>}
                </div>

                <button type="submit" className="btn-cgp-primary w-100" disabled={submitting}>
                  {role === 'admin' ? (
                    <ShieldCheck size={17} aria-hidden="true" />
                  ) : role === 'teacher' ? (
                    <Briefcase size={17} aria-hidden="true" />
                  ) : (
                    <KeyRound size={17} aria-hidden="true" />
                  )}
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                </button>
              </form>

              <div className="mt-4 pt-3 border-top text-center">
                <span className="small text-secondary">New user? </span>
                <Link to="/register" className="small fw-semibold">
                  Register
                </Link>
              </div>
            </div>
          </div>

          {/* All Three Demo Accounts */}
          <div className="col-12 col-lg-5">
            <div className="cgp-card-lavender p-4 h-100 d-flex flex-column justify-content-center gap-3">
              <div>
                <span className="cgp-kicker">Demo Accounts</span>
                <h2 className="h5 fw-bold mb-1">Explore by role</h2>
                <p className="small text-secondary mb-0">
                  All demo accounts use salted SHA-256 hashes stored locally in your browser.
                </p>
              </div>

              <div className="cgp-card p-3">
                <div className="cgp-meta mb-1">
                  <span className="cgp-meta-blue">Student</span>
                </div>
                <div className="font-mono-data small">student@portal.com</div>
                <div className="font-mono-data small mb-2">Student@123</div>
                <button
                  type="button"
                  className="btn-cgp-secondary w-100 py-1"
                  style={{ minHeight: 36, fontSize: '0.84rem' }}
                  onClick={() => fillDemo('student')}
                >
                  Fill Student Login
                </button>
              </div>

              <div className="cgp-card p-3">
                <div className="cgp-meta mb-1">
                  <span className="cgp-meta-accent">Teacher / Placement</span>
                </div>
                <div className="font-mono-data small">teacher@portal.com</div>
                <div className="font-mono-data small mb-2">Teacher@123</div>
                <button
                  type="button"
                  className="btn-cgp-secondary w-100 py-1"
                  style={{ minHeight: 36, fontSize: '0.84rem' }}
                  onClick={() => fillDemo('teacher')}
                >
                  Fill Teacher Login
                </button>
              </div>

              <div className="cgp-card p-3">
                <div className="cgp-meta mb-1">
                  <span className="fw-semibold" style={{ color: 'var(--cgp-ink)' }}>Administrator</span>
                </div>
                <div className="font-mono-data small">admin@portal.com</div>
                <div className="font-mono-data small mb-2">Admin@123</div>
                <button
                  type="button"
                  className="btn-cgp-secondary w-100 py-1"
                  style={{ minHeight: 36, fontSize: '0.84rem' }}
                  onClick={() => fillDemo('admin')}
                >
                  Fill Admin Login
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
