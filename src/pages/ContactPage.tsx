import { useEffect, useState, type FormEvent } from 'react';
import { Mail, MapPin, Phone, Send } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import { saveContactMessageToCloud } from '../services/firebaseSyncService';
import { InlineNotice } from '../components/FeedbackStates';

interface ContactErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

export function ContactPage() {
  const { user, isCloudUser } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<ContactErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [cloudWarning, setCloudWarning] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isCloudUser && user?.email) {
      setEmail(user.email);
    }
  }, [isCloudUser, user?.email]);

  const validate = (): ContactErrors => {
    const next: ContactErrors = {};
    if (name.trim().length < 2) next.name = 'Please enter your full name (at least 2 characters).';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Please enter a valid email address.';
    if (subject.trim().length < 3) next.subject = 'Please enter a clear subject (at least 3 characters).';
    if (message.trim().length < 10) next.message = 'Please enter a message of at least 10 characters.';
    return next;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(false);
    setCloudWarning(null);
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const created = dataService.createContactMessage({
        name: name.trim(),
        email: (isCloudUser && user?.email ? user.email : email).trim(),
        subject: subject.trim(),
        message: message.trim(),
      });

      if (isCloudUser) {
        try {
          await saveContactMessageToCloud(created);
        } catch (cloudErr) {
          setCloudWarning(
            cloudErr instanceof Error ? cloudErr.message : 'Saved locally, but cloud sync failed.'
          );
        }
      }

      if (!isCloudUser) {
        setName('');
        setEmail('');
      }
      setSubject('');
      setMessage('');
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Contact & Support</span>
          <h1 className="cgp-page-title">Get in touch with us</h1>
          <p className="cgp-section-lead">
            Questions about career paths, courses, campus placement preparation, or portal content? Send us a message
            and our admin team will review it in the dashboard.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          <div className="row g-4">
            <div className="col-12 col-lg-7">
              <div className="cgp-card p-4">
                <h2 className="h4 fw-bold mb-3">Send a message</h2>

                {submitted && (
                  <InlineNotice variant={cloudWarning ? 'warning' : 'success'} className="mb-3">
                    {cloudWarning
                      ? `Your message was saved locally, but could not be synced to the cloud: ${cloudWarning}`
                      : 'Thank you! Your message has been saved successfully. Portal administrators can review it under Contact Messages in the dashboard.'}
                  </InlineNotice>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  <div className="row g-3">
                    <div className="col-12 col-md-6">
                      <label htmlFor="contact-name" className="form-label">
                        Full Name
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
                        }}
                        placeholder="e.g. Aarav Kulkarni"
                      />
                      {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                    </div>

                    <div className="col-12 col-md-6">
                      <label htmlFor="contact-email" className="form-label">
                        Email Address
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                        value={email}
                        readOnly={Boolean(isCloudUser && user?.email)}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
                        }}
                        placeholder="you@college.edu"
                      />
                      {isCloudUser && user?.email && (
                        <div className="form-text">Using your verified Google sign-in email.</div>
                      )}
                      {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                    </div>

                    <div className="col-12">
                      <label htmlFor="contact-subject" className="form-label">
                        Subject
                      </label>
                      <input
                        id="contact-subject"
                        type="text"
                        className={`form-control ${errors.subject ? 'is-invalid' : ''}`}
                        value={subject}
                        onChange={(e) => {
                          setSubject(e.target.value);
                          if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                        }}
                        placeholder="How can we help?"
                      />
                      {errors.subject && <div className="invalid-feedback">{errors.subject}</div>}
                    </div>

                    <div className="col-12">
                      <label htmlFor="contact-message" className="form-label">
                        Message
                      </label>
                      <textarea
                        id="contact-message"
                        rows={5}
                        className={`form-control ${errors.message ? 'is-invalid' : ''}`}
                        value={message}
                        onChange={(e) => {
                          setMessage(e.target.value);
                          if (errors.message) setErrors((prev) => ({ ...prev, message: undefined }));
                        }}
                        placeholder="Share your question or feedback..."
                      />
                      {errors.message && <div className="invalid-feedback">{errors.message}</div>}
                    </div>

                    <div className="col-12">
                      <button type="submit" className="btn-cgp-primary" disabled={submitting}>
                        <Send size={16} aria-hidden="true" />
                        <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>

            <div className="col-12 col-lg-5 d-flex flex-column gap-4">
              <div className="cgp-card p-4">
                <h2 className="h5 fw-bold mb-3">Portal Contact Details</h2>
                <div className="d-flex flex-column gap-3">
                  <div className="d-flex align-items-start gap-3">
                    <Mail size={18} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <div className="fw-semibold small">Email</div>
                      <div className="text-secondary small">guidance@careerportal.edu</div>
                    </div>
                  </div>
                  <div className="d-flex align-items-start gap-3">
                    <Phone size={18} className="text-primary flex-shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <div className="fw-semibold small">Helpline</div>
                      <div className="text-secondary small tabular-nums">+91 80 4000 2410</div>
                    </div>
                  </div>
                  <div className="d-flex align-items-start gap-3">
                    <MapPin size={18} style={{ color: 'var(--cgp-purple)' }} className="flex-shrink-0 mt-1" aria-hidden="true" />
                    <div>
                      <div className="fw-semibold small">Office</div>
                      <div className="text-secondary small">
                        Training, Placement & Career Counselling Cell, Academic Block B, Monday–Friday (9:30 AM – 5:00
                        PM)
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="cgp-card-lavender p-4">
                <h3 className="h6 fw-bold mb-2">Common inquiries</h3>
                <ul className="list-unstyled d-flex flex-column gap-2 small text-secondary mb-0">
                  <li>Choosing between technical and management career tracks</li>
                  <li>Recommended certifications for campus placements</li>
                  <li>Suggesting updated free learning resources</li>
                  <li>Reporting outdated sample links or form issues</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
