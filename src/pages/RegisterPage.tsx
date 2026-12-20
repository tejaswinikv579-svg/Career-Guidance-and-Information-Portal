import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GraduationCap, UserPlus, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { InlineNotice } from '../components/FeedbackStates';

type RegisterRole = 'student' | 'teacher';

export function RegisterPage() {
  const navigate = useNavigate();
  const { registerStudent, registerTeacher } = useAuth();

  const [role, setRole] = useState<RegisterRole>('student');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [yearOfStudy, setYearOfStudy] = useState('3rd Year');
  const [employeeId, setEmployeeId] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [teacherPendingMessage, setTeacherPendingMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (name.trim().length < 2) next.name = 'Please enter your full name.';
    if (!email.trim()) next.email = 'Please enter your email address.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Please enter a valid email address.';
    if (!department.trim()) next.department = 'Please enter your department.';
    if (role === 'teacher' && employeeId.trim().length < 3) {
      next.employeeId = 'Please enter your employee ID (at least 3 characters).';
    }
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setTeacherPendingMessage(null);
    if (!validate()) return;

    setSubmitting(true);
    try {
      if (role === 'student') {
        const res = await registerStudent({
          name: name.trim(),
          email: email.trim(),
          password,
          department: department.trim(),
          yearOfStudy,
        });
        if (!res.ok) {
          setFormError(res.error ?? 'Could not create student account.');
        } else {
          navigate('/home', { replace: true });
        }
      } else {
        const res = await registerTeacher({
          name: name.trim(),
          email: email.trim(),
          password,
          department: department.trim(),
          employeeId: employeeId.trim(),
        });
        if (!res.ok) {
          setFormError(res.error ?? 'Could not submit teacher registration.');
        } else {
          setTeacherPendingMessage(
            'Your Teacher / Placement account has been registered and is awaiting admin approval before you can sign in.'
          );
          setName('');
          setEmail('');
          setEmployeeId('');
          setPassword('');
          setConfirmPassword('');
        }
      }
    } catch (err) {
      console.error('Registration error:', err);
      setFormError('An unexpected error occurred during registration. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex flex-column justify-content-center py-4 py-md-5" style={{ background: 'linear-gradient(180deg, #ffffff 0%, #f3f5ff 55%, #f7f9fc 100%)' }}>
      <div className="container" style={{ maxWidth: 640 }}>
        <div className="text-center mb-4">
          <div className="d-inline-flex align-items-center gap-2 mb-2">
            <span className="cgp-brand-mark" aria-hidden="true">
              <GraduationCap size={20} strokeWidth={2.2} />
            </span>
            <span className="font-display fw-bold fs-4 text-dark">Career Guidance and Information Portal</span>
          </div>
          <p className="text-secondary small mb-0">Create a new Student or Teacher / Placement Department account.</p>
        </div>

        <div className="cgp-card p-4 p-md-5">
          <Link to="/" className="btn-cgp-ghost p-0 mb-3">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Back to Sign In</span>
          </Link>

          <h1 className="h3 fw-bold mb-3">Register Account</h1>

          <div className="mb-4">
            <label className="form-label d-block mb-2">Register As</label>
            <div className="cgp-filter-bar" role="tablist" aria-label="Account type">
              <button
                type="button"
                role="tab"
                aria-selected={role === 'student'}
                className={`cgp-filter-btn flex-fill ${role === 'student' ? 'active' : ''}`}
                onClick={() => {
                  setRole('student');
                  setErrors({});
                  setFormError(null);
                  setTeacherPendingMessage(null);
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
                  setErrors({});
                  setFormError(null);
                  setTeacherPendingMessage(null);
                }}
              >
                Teacher / Placement
              </button>
            </div>
          </div>

          {role === 'teacher' && !teacherPendingMessage && (
            <InlineNotice variant="info" className="mb-3">
              New Teacher / Placement Department accounts require approval from an Admin before signing in.
            </InlineNotice>
          )}

          {teacherPendingMessage && (
            <InlineNotice variant="success" className="mb-3">
              <div>
                <strong>Registration received.</strong> {teacherPendingMessage}
                <div className="mt-2">
                  <Link to="/" className="fw-semibold text-decoration-underline">
                    Return to Sign In
                  </Link>
                </div>
              </div>
            </InlineNotice>
          )}

          {formError && (
            <InlineNotice variant="danger" className="mb-3">
              {formError}
            </InlineNotice>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
              <label htmlFor="reg-name" className="form-label">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'teacher' ? 'e.g. Prof. Meera Rao' : 'e.g. Rohan Nair'}
              />
              {errors.name && <div className="invalid-feedback">{errors.name}</div>}
            </div>

            <div className="mb-3">
              <label htmlFor="reg-email" className="form-label">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@college.edu"
              />
              {errors.email && <div className="invalid-feedback">{errors.email}</div>}
            </div>

            <div className="row g-3 mb-3">
              <div className="col-12 col-sm-7">
                <label htmlFor="reg-dept" className="form-label">
                  Department
                </label>
                <input
                  id="reg-dept"
                  type="text"
                  className={`form-control ${errors.department ? 'is-invalid' : ''}`}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Training & Placement Cell"
                />
                {errors.department && <div className="invalid-feedback">{errors.department}</div>}
              </div>

              {role === 'student' ? (
                <div className="col-12 col-sm-5">
                  <label htmlFor="reg-year" className="form-label">
                    Year of Study
                  </label>
                  <select
                    id="reg-year"
                    className="form-select"
                    value={yearOfStudy}
                    onChange={(e) => setYearOfStudy(e.target.value)}
                  >
                    <option value="1st Year">1st Year</option>
                    <option value="2nd Year">2nd Year</option>
                    <option value="3rd Year">3rd Year</option>
                    <option value="4th Year">4th Year</option>
                    <option value="Postgraduate">Postgraduate</option>
                  </select>
                </div>
              ) : (
                <div className="col-12 col-sm-5">
                  <label htmlFor="reg-emp-id" className="form-label">
                    Employee ID
                  </label>
                  <input
                    id="reg-emp-id"
                    type="text"
                    className={`form-control ${errors.employeeId ? 'is-invalid' : ''}`}
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="e.g. FAC-208"
                  />
                  {errors.employeeId && <div className="invalid-feedback">{errors.employeeId}</div>}
                </div>
              )}
            </div>

            <div className="row g-3 mb-4">
              <div className="col-12 col-sm-6">
                <label htmlFor="reg-password" className="form-label">
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                />
                {errors.password && <div className="invalid-feedback">{errors.password}</div>}
              </div>
              <div className="col-12 col-sm-6">
                <label htmlFor="reg-confirm" className="form-label">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                />
                {errors.confirmPassword && <div className="invalid-feedback">{errors.confirmPassword}</div>}
              </div>
            </div>

            <button type="submit" className="btn-cgp-primary w-100" disabled={submitting}>
              <UserPlus size={17} aria-hidden="true" />
              <span>
                {submitting
                  ? 'Creating Account...'
                  : role === 'teacher'
                  ? 'Submit Teacher Registration'
                  : 'Create Student Account'}
              </span>
            </button>
          </form>

          <div className="mt-4 pt-3 border-top text-center">
            <span className="small text-secondary">Already have an account? </span>
            <Link to="/" className="small fw-semibold">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
