import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, X, ExternalLink, Briefcase, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import {
  saveJobToCloud,
  deleteJobFromCloud,
  saveCourseToCloud,
  deleteCourseFromCloud,
} from '../services/firebaseSyncService';
import type { CourseRecord, JobRecord, OpportunityType } from '../types/models';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState, InlineNotice } from '../components/FeedbackStates';

type TeacherTab = 'jobs' | 'courses';

const TEACHER_JOB_TYPES: OpportunityType[] = [
  'Internship',
  'Full-Time',
  'Part-Time',
  'Campus Placement',
  'Interview Link',
];

function splitCsv(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function TeacherDashboardPage() {
  const { user, isCloudUser, syncingCloud } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<TeacherTab>('jobs');
  const [refreshTick, setRefreshTick] = useState(0);
  const [banner, setBanner] = useState<{ type: 'success' | 'danger' | 'warning'; text: string } | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalEntity, setModalEntity] = useState<'job' | 'course'>('job');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<{
    entity: 'job' | 'course';
    id: string;
    label: string;
  } | null>(null);

  // Surface route-guard notice (e.g., "Quiz is available for students only")
  useEffect(() => {
    const state = location.state as { notice?: string } | null;
    if (state?.notice) {
      setBanner({ type: 'warning', text: state.notice });
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  useEffect(() => {
    if (!syncingCloud) {
      setRefreshTick((t) => t + 1);
    }
  }, [syncingCloud]);

  if (!user) return null;

  void refreshTick;
  const reload = () => setRefreshTick((t) => t + 1);

  const myJobs = dataService.getJobs().filter((j) => j.createdByUserId === user.id);
  const myCourses = dataService.getCourses().filter((c) => c.createdByUserId === user.id);

  const updateField = (key: string, value: string) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    setFormError(null);
  };

  const openCreateJob = () => {
    setModalEntity('job');
    setEditingId(null);
    setFormError(null);
    setFormState({
      title: '',
      company: '',
      type: 'Campus Placement',
      location: '',
      workMode: 'Hybrid',
      skills: '',
      qualifications: '',
      applicationLink: 'https://',
      deadline: '2027-03-15',
      description: '',
    });
    setModalOpen(true);
  };

  const openEditJob = (job: JobRecord) => {
    setModalEntity('job');
    setEditingId(job.id);
    setFormError(null);
    setFormState({
      title: job.title,
      company: job.company,
      type: job.type,
      location: job.location,
      workMode: job.workMode,
      skills: job.skills.join(', '),
      qualifications: job.qualifications,
      applicationLink: job.applicationLink,
      deadline: job.deadline,
      description: job.description,
    });
    setModalOpen(true);
  };

  const openCreateCourse = () => {
    setModalEntity('course');
    setEditingId(null);
    setFormError(null);
    setFormState({
      name: '',
      category: 'Placement Preparation',
      description: '',
      duration: '6 Weeks',
      level: 'Beginner',
      eligibility: 'Open to all enrolled students.',
      skillsCovered: '',
      learningResourceLink: 'https://',
      certificationInfo: 'College placement cell certificate upon completion.',
    });
    setModalOpen(true);
  };

  const openEditCourse = (course: CourseRecord) => {
    setModalEntity('course');
    setEditingId(course.id);
    setFormError(null);
    setFormState({
      name: course.name,
      category: course.category,
      description: course.description,
      duration: course.duration,
      level: course.level,
      eligibility: course.eligibility,
      skillsCovered: course.skillsCovered.join(', '),
      learningResourceLink: course.learningResourceLink ?? '',
      certificationInfo: course.certificationInfo,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const str = (k: string) => String(formState[k] ?? '').trim();

    try {
      let cloudWarning: string | null = null;
      let successMsg = '';

      if (modalEntity === 'job') {
        if (!str('title') || !str('company') || !str('location') || !str('deadline')) {
          setFormError('Title, company, location, and deadline are required.');
          return;
        }
        if (!/^https?:\/\//i.test(str('applicationLink'))) {
          setFormError('Application or interview link must be a valid URL starting with https:// or http://.');
          return;
        }
        const payload: Omit<JobRecord, 'id'> = {
          title: str('title'),
          company: str('company'),
          type: (str('type') || 'Campus Placement') as OpportunityType,
          location: str('location'),
          workMode: (str('workMode') || 'Hybrid') as JobRecord['workMode'],
          skills: splitCsv(str('skills')),
          qualifications: str('qualifications') || 'Open to eligible students.',
          applicationLink: str('applicationLink'),
          deadline: str('deadline'),
          description: str('description') || 'Posted by Teacher / Placement Department.',
          isSampleEntry: false,
          postedAt: new Date().toISOString().slice(0, 10),
        };
        const saved = editingId
          ? dataService.updateJob(editingId, payload)
          : dataService.createJob(payload);
        successMsg = editingId
          ? `Updated "${payload.title}".`
          : `Posted "${payload.title}". It is now live on the student Jobs & Internships page.`;
        if (isCloudUser && saved) {
          try {
            await saveJobToCloud(saved, !editingId, 'teacher');
          } catch (cloudErr) {
            cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud sync failed.';
          }
        }
      } else {
        if (!str('name') || !str('description') || !str('duration')) {
          setFormError('Course name, description, and duration are required.');
          return;
        }
        if (str('learningResourceLink') && !/^https?:\/\//i.test(str('learningResourceLink'))) {
          setFormError('Learning resource link must start with https:// or http://.');
          return;
        }
        const payload: Omit<CourseRecord, 'id'> = {
          name: str('name'),
          category: str('category') || 'Placement Preparation',
          shortDescription: str('description').slice(0, 140),
          description: str('description'),
          duration: str('duration'),
          level: (str('level') || 'Beginner') as CourseRecord['level'],
          eligibility: str('eligibility') || 'Open to all students.',
          skillsCovered: splitCsv(str('skillsCovered')),
          learningResourceIds: [],
          learningResourceLink: str('learningResourceLink') || undefined,
          certificationInfo: str('certificationInfo') || 'Completion certificate info provided by department.',
          provider: `${user.department || 'Placement Department'}`,
          popular: false,
        };
        const saved = editingId
          ? dataService.updateCourse(editingId, payload)
          : dataService.createCourse(payload);
        successMsg = editingId
          ? `Updated course "${payload.name}".`
          : `Added course "${payload.name}". It is now live on the student Courses page.`;
        if (isCloudUser && saved) {
          try {
            await saveCourseToCloud(saved, !editingId, 'teacher');
          } catch (cloudErr) {
            cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud sync failed.';
          }
        }
      }

      if (cloudWarning) {
        setBanner({ type: 'warning', text: `${successMsg} Saved locally, but cloud sync failed: ${cloudWarning}` });
      } else {
        setBanner({ type: 'success', text: successMsg });
      }

      setModalOpen(false);
      reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save entry.');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.entity === 'job') {
        dataService.deleteJob(deleteTarget.id);
      } else {
        dataService.deleteCourse(deleteTarget.id);
      }

      let cloudWarning: string | null = null;
      if (isCloudUser) {
        try {
          if (deleteTarget.entity === 'job') {
            await deleteJobFromCloud(deleteTarget.id);
          } else {
            await deleteCourseFromCloud(deleteTarget.id);
          }
        } catch (cloudErr) {
          cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud delete failed.';
        }
      }

      if (cloudWarning) {
        setBanner({
          type: 'warning',
          text: `Deleted "${deleteTarget.label}" locally, but cloud sync failed: ${cloudWarning}`,
        });
      } else {
        setBanner({ type: 'success', text: `Deleted "${deleteTarget.label}".` });
      }
      setDeleteTarget(null);
      reload();
    } catch (err) {
      setBanner({ type: 'danger', text: err instanceof Error ? err.message : 'Unable to delete entry.' });
      setDeleteTarget(null);
    }
  };

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Teacher / Placement Department</span>
          <h1 className="cgp-page-title mb-1">Welcome, {user.name}</h1>
          <div className="cgp-meta">
            <span>{user.department || 'Placement Department'}</span>
            {user.employeeId && (
              <>
                <span className="cgp-meta-sep" aria-hidden="true">·</span>
                <span className="font-mono-data">ID: {user.employeeId}</span>
              </>
            )}
            <span className="cgp-meta-sep" aria-hidden="true">·</span>
            <span>Manage your posted jobs, interview links, and courses</span>
          </div>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          {banner && (
            <InlineNotice variant={banner.type} className="mb-4">
              <div className="d-flex w-100 justify-content-between align-items-center gap-3">
                <span>{banner.text}</span>
                <button
                  type="button"
                  className="btn btn-sm p-0 border-0 bg-transparent text-reset"
                  onClick={() => setBanner(null)}
                  aria-label="Dismiss notification"
                >
                  <X size={16} />
                </button>
              </div>
            </InlineNotice>
          )}

          {/* Overview Cards */}
          <div className="row g-4 mb-4">
            <div className="col-12 col-md-6 col-lg-4">
              <div className="cgp-card p-4">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="cgp-stat-label mt-0">Jobs / Interview Links Posted</span>
                  <Briefcase size={20} className="text-primary" aria-hidden="true" />
                </div>
                <div className="cgp-stat-value">{myJobs.length}</div>
                <div className="mt-3">
                  <Link to="/opportunities" className="small fw-semibold">
                    View on student Jobs page
                  </Link>
                </div>
              </div>
            </div>
            <div className="col-12 col-md-6 col-lg-4">
              <div className="cgp-card p-4">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <span className="cgp-stat-label mt-0">Courses Added by You</span>
                  <BookOpen size={20} style={{ color: 'var(--cgp-purple)' }} aria-hidden="true" />
                </div>
                <div className="cgp-stat-value">{myCourses.length}</div>
                <div className="mt-3">
                  <Link to="/courses" className="small fw-semibold">
                    View on student Courses page
                  </Link>
                </div>
              </div>
            </div>
            <div className="col-12 col-lg-4">
              <div className="cgp-card-lavender p-4 d-flex flex-column justify-content-center gap-2">
                <div className="fw-bold">Quick Actions</div>
                <p className="small text-secondary mb-2">
                  Entries you publish appear immediately on student pages labeled &ldquo;Posted by Teacher/Placement
                  Cell&rdquo;.
                </p>
                <div className="d-flex flex-wrap gap-2">
                  <button type="button" className="btn-cgp-primary py-2 px-3" onClick={openCreateJob}>
                    <Plus size={15} /> Add Job / Interview Link
                  </button>
                  <button type="button" className="btn-cgp-secondary py-2 px-3" onClick={openCreateCourse}>
                    <Plus size={15} /> Add Course
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Section Switch */}
          <div className="cgp-filter-bar mb-4" role="tablist" aria-label="Teacher dashboard sections">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'jobs'}
              className={`cgp-filter-btn ${activeTab === 'jobs' ? 'active' : ''}`}
              onClick={() => setActiveTab('jobs')}
            >
              My Jobs & Interview Links ({myJobs.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'courses'}
              className={`cgp-filter-btn ${activeTab === 'courses' ? 'active' : ''}`}
              onClick={() => setActiveTab('courses')}
            >
              My Courses ({myCourses.length})
            </button>
          </div>

          {/* MY JOBS & INTERVIEW LINKS */}
          {activeTab === 'jobs' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
                <div>
                  <h2 className="h5 fw-bold mb-0">Manage Jobs & Interview Links</h2>
                  <p className="small text-secondary mb-0">
                    You can edit or delete only the entries you posted.
                  </p>
                </div>
                <button type="button" className="btn-cgp-primary py-2 px-3" onClick={openCreateJob}>
                  <Plus size={16} /> Add Entry
                </button>
              </div>
              {myJobs.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No jobs or interview links posted yet"
                    description="Post your first placement drive, internship, or interview link so students can discover it right away."
                    actionLabel="Post Job / Interview Link"
                    onAction={openCreateJob}
                  />
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table cgp-table mb-0">
                    <thead>
                      <tr>
                        <th>Title & Company</th>
                        <th>Type</th>
                        <th>Location</th>
                        <th>Deadline</th>
                        <th>Link</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myJobs.map((job) => (
                        <tr key={job.id}>
                          <td>
                            <div className="fw-semibold">{job.title}</div>
                            <div className="small text-secondary">{job.company}</div>
                          </td>
                          <td className="text-nowrap">{job.type}</td>
                          <td className="text-nowrap">{job.location}</td>
                          <td className="tabular-nums text-nowrap">{job.deadline}</td>
                          <td>
                            <a href={job.applicationLink} target="_blank" rel="noopener noreferrer" className="small d-inline-flex align-items-center gap-1">
                              <span>Open</span>
                              <ExternalLink size={13} />
                            </a>
                          </td>
                          <td className="text-end text-nowrap">
                            <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditJob(job)}>
                              <Pencil size={14} className="me-1" /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setDeleteTarget({ entity: 'job', id: job.id, label: job.title })}
                            >
                              <Trash2 size={14} className="me-1" /> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* MY COURSES */}
          {activeTab === 'courses' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
                <div>
                  <h2 className="h5 fw-bold mb-0">Manage Courses</h2>
                  <p className="small text-secondary mb-0">
                    Courses you add appear immediately on the student Courses page.
                  </p>
                </div>
                <button type="button" className="btn-cgp-primary py-2 px-3" onClick={openCreateCourse}>
                  <Plus size={16} /> Add Course
                </button>
              </div>
              {myCourses.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No courses added yet"
                    description="Share a curated course, bootcamp, or certification track for students."
                    actionLabel="Add Course"
                    onAction={openCreateCourse}
                  />
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table cgp-table mb-0">
                    <thead>
                      <tr>
                        <th>Course Name</th>
                        <th>Duration</th>
                        <th>Eligibility</th>
                        <th>Resource</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myCourses.map((course) => (
                        <tr key={course.id}>
                          <td>
                            <div className="fw-semibold">{course.name}</div>
                            <div className="small text-secondary">{course.skillsCovered.join(', ')}</div>
                          </td>
                          <td className="tabular-nums text-nowrap">{course.duration}</td>
                          <td className="small">{course.eligibility}</td>
                          <td>
                            {course.learningResourceLink ? (
                              <a href={course.learningResourceLink} target="_blank" rel="noopener noreferrer" className="small d-inline-flex align-items-center gap-1">
                                <span>Open</span>
                                <ExternalLink size={13} />
                              </a>
                            ) : (
                              <span className="text-secondary small">—</span>
                            )}
                          </td>
                          <td className="text-end text-nowrap">
                            <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditCourse(course)}>
                              <Pencil size={14} className="me-1" /> Edit
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setDeleteTarget({ entity: 'course', id: course.id, label: course.name })}
                            >
                              <Trash2 size={14} className="me-1" /> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="cgp-modal-backdrop" role="dialog" aria-modal="true" onClick={() => setModalOpen(false)}>
          <div className="cgp-modal-panel p-4" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <h3 className="h5 fw-bold mb-0">
                {editingId
                  ? modalEntity === 'job'
                    ? 'Edit Job / Interview Link'
                    : 'Edit Course'
                  : modalEntity === 'job'
                  ? 'Add Job / Interview Link'
                  : 'Add Course'}
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-light p-1"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <InlineNotice variant="danger" className="mb-3">
                {formError}
              </InlineNotice>
            )}

            <form onSubmit={handleSave} className="row g-3">
              {modalEntity === 'job' ? (
                <>
                  <div className="col-12 col-md-7">
                    <label className="form-label">Title</label>
                    <input
                      className="form-control"
                      value={formState.title ?? ''}
                      onChange={(e) => updateField('title', e.target.value)}
                      placeholder="e.g. Campus Interview — Software Trainee"
                    />
                  </div>
                  <div className="col-12 col-md-5">
                    <label className="form-label">Company</label>
                    <input
                      className="form-control"
                      value={formState.company ?? ''}
                      onChange={(e) => updateField('company', e.target.value)}
                      placeholder="e.g. Infosys Campus Drive"
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Type</label>
                    <select
                      className="form-select"
                      value={formState.type ?? 'Campus Placement'}
                      onChange={(e) => updateField('type', e.target.value)}
                    >
                      {TEACHER_JOB_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Location</label>
                    <input
                      className="form-control"
                      value={formState.location ?? ''}
                      onChange={(e) => updateField('location', e.target.value)}
                      placeholder="e.g. Campus Hall / Remote"
                    />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Work Mode</label>
                    <select
                      className="form-select"
                      value={formState.workMode ?? 'Hybrid'}
                      onChange={(e) => updateField('workMode', e.target.value)}
                    >
                      <option value="On-site">On-site</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="Remote">Remote</option>
                    </select>
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Application or Interview Link (URL)</label>
                    <input
                      type="url"
                      className="form-control"
                      value={formState.applicationLink ?? ''}
                      onChange={(e) => updateField('applicationLink', e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Deadline</label>
                    <input
                      type="date"
                      className="form-control"
                      value={formState.deadline ?? ''}
                      onChange={(e) => updateField('deadline', e.target.value)}
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Qualification</label>
                    <input
                      className="form-control"
                      value={formState.qualifications ?? ''}
                      onChange={(e) => updateField('qualifications', e.target.value)}
                      placeholder="e.g. Final-year B.Tech / BCA / B.Sc CS"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Required Skills (comma-separated)</label>
                    <input
                      className="form-control"
                      value={formState.skills ?? ''}
                      onChange={(e) => updateField('skills', e.target.value)}
                      placeholder="Java, SQL, Communication"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea
                      rows={3}
                      className="form-control"
                      value={formState.description ?? ''}
                      onChange={(e) => updateField('description', e.target.value)}
                      placeholder="Share round details, timings, or preparation notes..."
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="col-12 col-md-7">
                    <label className="form-label">Course Name</label>
                    <input
                      className="form-control"
                      value={formState.name ?? ''}
                      onChange={(e) => updateField('name', e.target.value)}
                      placeholder="e.g. Campus Interview Aptitude Sprint"
                    />
                  </div>
                  <div className="col-12 col-md-5">
                    <label className="form-label">Duration</label>
                    <input
                      className="form-control"
                      value={formState.duration ?? ''}
                      onChange={(e) => updateField('duration', e.target.value)}
                      placeholder="e.g. 6 Weeks"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea
                      rows={3}
                      className="form-control"
                      value={formState.description ?? ''}
                      onChange={(e) => updateField('description', e.target.value)}
                      placeholder="Summarize what students will learn..."
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Eligibility</label>
                    <input
                      className="form-control"
                      value={formState.eligibility ?? ''}
                      onChange={(e) => updateField('eligibility', e.target.value)}
                      placeholder="e.g. 3rd and 4th year students"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Skills Covered (comma-separated)</label>
                    <input
                      className="form-control"
                      value={formState.skillsCovered ?? ''}
                      onChange={(e) => updateField('skillsCovered', e.target.value)}
                      placeholder="Aptitude, SQL, Resume Writing"
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Learning Resource Link (URL)</label>
                    <input
                      type="url"
                      className="form-control"
                      value={formState.learningResourceLink ?? ''}
                      onChange={(e) => updateField('learningResourceLink', e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Certification Info</label>
                    <input
                      className="form-control"
                      value={formState.certificationInfo ?? ''}
                      onChange={(e) => updateField('certificationInfo', e.target.value)}
                    />
                  </div>
                </>
              )}

              <div className="col-12 d-flex justify-content-end gap-2 pt-3 border-top">
                <button type="button" className="btn-cgp-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-cgp-primary">
                  {editingId ? 'Save Changes' : modalEntity === 'job' ? 'Post Entry' : 'Add Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Confirm Deletion"
        message={
          deleteTarget
            ? `Are you sure you want to delete "${deleteTarget.label}"? This action cannot be undone.`
            : ''
        }
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
