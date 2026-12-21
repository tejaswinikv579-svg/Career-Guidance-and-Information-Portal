import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, X, CheckCircle2, Ban, UserCheck, CloudUpload, RefreshCw } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { dataService } from '../services/dataService';
import {
  saveCareerToCloud,
  deleteCareerFromCloud,
  saveCourseToCloud,
  deleteCourseFromCloud,
  saveJobToCloud,
  deleteJobFromCloud,
  saveInternshipToCloud,
  deleteInternshipFromCloud,
  saveResourceToCloud,
  deleteResourceFromCloud,
  updateTeacherApprovalInCloud,
  updateContactMessageStatusInCloud,
  deleteContactMessageFromCloud,
  syncSampleCatalogToCloud,
} from '../services/firebaseSyncService';
import { CAREER_CATEGORIES } from '../data/seedData';
import type {
  CareerRecord,
  CareerCategory,
  CourseRecord,
  JobRecord,
  InternshipRecord,
  LearningResourceRecord,
  OpportunityType,
  ApprovalStatus,
} from '../types/models';
import { ConfirmModal } from '../components/ConfirmModal';
import { EmptyState, InlineNotice } from '../components/FeedbackStates';

type AdminTab =
  | 'overview'
  | 'approvals'
  | 'careers'
  | 'courses'
  | 'jobs'
  | 'internships'
  | 'resources'
  | 'users'
  | 'messages';

type EntityType = 'career' | 'course' | 'job' | 'internship' | 'resource';

function splitCsv(value: string): string[] {
  return value
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AdminDashboardPage() {
  const { user, isCloudUser, syncingCloud, refreshCloudData } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [refreshTick, setRefreshTick] = useState(0);
  const [banner, setBanner] = useState<{ type: 'success' | 'danger' | 'warning'; text: string } | null>(null);
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  // Modal state for Add / Edit forms
  const [modalOpen, setModalOpen] = useState(false);
  const [modalEntity, setModalEntity] = useState<EntityType>('career');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formState, setFormState] = useState<Record<string, string | boolean>>({});
  const [formError, setFormError] = useState<string | null>(null);

  // Confirmation modal for deletions
  const [deleteTarget, setDeleteTarget] = useState<{
    entity: EntityType | 'message' | 'user';
    id: string;
    label: string;
  } | null>(null);

  // Show route-guard notice (e.g., "Quiz is available for students only")
  useEffect(() => {
    const state = location.state as { notice?: string } | null;
    if (state?.notice) {
      setBanner({ type: 'warning', text: state.notice });
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [location, navigate]);

  // Refresh local view whenever a background cloud fetch completes
  useEffect(() => {
    if (!syncingCloud) {
      setRefreshTick((t) => t + 1);
    }
  }, [syncingCloud]);

  const reload = () => setRefreshTick((t) => t + 1);

  void refreshTick;
  const stats = dataService.getDashboardStats();
  const careers = dataService.getCareers();
  const courses = dataService.getCourses();
  const jobs = dataService.getJobs();
  const internships = dataService.getInternships();
  const resources = dataService.getLearningResources();
  const teachers = dataService.getTeachers();
  const allUsers = dataService.getAllUsers();
  const quizResults = dataService.getQuizResults();
  const messages = dataService.getContactMessages();

  const flash = (type: 'success' | 'danger' | 'warning', text: string) => {
    setBanner({ type, text });
  };

  const handleSyncSampleCatalog = async () => {
    setSyncingCatalog(true);
    try {
      const count = await syncSampleCatalogToCloud();
      await refreshCloudData();
      reload();
      flash('success', `Synced ${count} sample catalog items to Firestore.`);
    } catch (err) {
      flash('danger', err instanceof Error ? err.message : 'Unable to sync sample catalog to Firestore.');
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleRefreshCloud = async () => {
    try {
      await refreshCloudData();
      reload();
      flash('success', 'Refreshed data from Firestore.');
    } catch (err) {
      flash('danger', err instanceof Error ? err.message : 'Unable to refresh cloud data.');
    }
  };

  // ---------------- Teacher Approval Handler ----------------
  const setTeacherStatus = async (teacherId: string, name: string, status: ApprovalStatus) => {
    try {
      dataService.updateTeacherApprovalStatus(teacherId, status);
      if (isCloudUser) {
        try {
          await updateTeacherApprovalInCloud(teacherId, status);
        } catch (cloudErr) {
          reload();
          flash(
            'warning',
            `Updated ${name} locally to ${status}, but cloud sync failed: ${
              cloudErr instanceof Error ? cloudErr.message : 'check Firestore permissions.'
            }`
          );
          return;
        }
      }
      flash('success', `Updated ${name}'s status to ${status}.`);
      reload();
    } catch (err) {
      flash('danger', err instanceof Error ? err.message : 'Unable to update teacher status.');
    }
  };

  // ---------------- Open Add / Edit Modal ----------------
  const openCreateModal = (entity: EntityType) => {
    setModalEntity(entity);
    setEditingId(null);
    setFormError(null);

    if (entity === 'career') {
      setFormState({
        title: '',
        category: CAREER_CATEGORIES[0],
        shortDescription: '',
        description: '',
        qualification: '',
        technicalSkills: '',
        softSkills: '',
        opportunities: '',
        learningPath: '',
        averageGrowthOutlook: 'Steady demand across graduate entry tracks.',
        featured: false,
      });
    } else if (entity === 'course') {
      setFormState({
        name: '',
        category: 'Programming',
        shortDescription: '',
        description: '',
        duration: '8 Weeks',
        level: 'Beginner',
        eligibility: 'Open to all college students.',
        skillsCovered: '',
        learningResourceLink: '',
        certificationInfo: 'Optional completion certificate available.',
        provider: '',
        popular: false,
      });
    } else if (entity === 'job') {
      setFormState({
        title: '',
        company: '',
        qualifications: '',
        skills: '',
        location: 'Remote',
        workMode: 'Remote',
        type: 'Full-Time',
        deadline: '2027-03-01',
        applicationLink: 'https://www.naukri.com',
        description: '',
        isSampleEntry: true,
      });
    } else if (entity === 'internship') {
      setFormState({
        title: '',
        company: '',
        qualifications: '',
        skills: '',
        location: 'Remote',
        workMode: 'Remote',
        duration: '8 Weeks',
        stipendInfo: 'Sample listing — verify on official portal',
        deadline: '2027-03-01',
        applicationLink: 'https://internshala.com',
        description: '',
        isSampleEntry: true,
      });
    } else {
      setFormState({
        title: '',
        provider: '',
        url: 'https://',
        category: 'Programming',
        format: 'Documentation',
        description: '',
      });
    }
    setModalOpen(true);
  };

  const openEditCareer = (c: CareerRecord) => {
    setModalEntity('career');
    setEditingId(c.id);
    setFormError(null);
    setFormState({
      title: c.title,
      category: c.category,
      shortDescription: c.shortDescription,
      description: c.description,
      qualification: c.qualification,
      technicalSkills: c.technicalSkills.join(', '),
      softSkills: c.softSkills.join(', '),
      opportunities: c.opportunities.join(', '),
      learningPath: c.learningPath.join('\n'),
      averageGrowthOutlook: c.averageGrowthOutlook,
      featured: c.featured,
    });
    setModalOpen(true);
  };

  const openEditCourse = (c: CourseRecord) => {
    setModalEntity('course');
    setEditingId(c.id);
    setFormError(null);
    setFormState({
      name: c.name,
      category: c.category,
      shortDescription: c.shortDescription,
      description: c.description,
      duration: c.duration,
      level: c.level,
      eligibility: c.eligibility,
      skillsCovered: c.skillsCovered.join(', '),
      learningResourceLink: c.learningResourceLink ?? '',
      certificationInfo: c.certificationInfo,
      provider: c.provider,
      popular: c.popular,
    });
    setModalOpen(true);
  };

  const openEditJob = (j: JobRecord) => {
    setModalEntity('job');
    setEditingId(j.id);
    setFormError(null);
    setFormState({
      title: j.title,
      company: j.company,
      qualifications: j.qualifications,
      skills: j.skills.join(', '),
      location: j.location,
      workMode: j.workMode,
      type: j.type,
      deadline: j.deadline,
      applicationLink: j.applicationLink,
      description: j.description,
      isSampleEntry: j.isSampleEntry,
    });
    setModalOpen(true);
  };

  const openEditInternship = (i: InternshipRecord) => {
    setModalEntity('internship');
    setEditingId(i.id);
    setFormError(null);
    setFormState({
      title: i.title,
      company: i.company,
      qualifications: i.qualifications,
      skills: i.skills.join(', '),
      location: i.location,
      workMode: i.workMode,
      duration: i.duration,
      stipendInfo: i.stipendInfo,
      deadline: i.deadline,
      applicationLink: i.applicationLink,
      description: i.description,
      isSampleEntry: i.isSampleEntry,
    });
    setModalOpen(true);
  };

  const openEditResource = (r: LearningResourceRecord) => {
    setModalEntity('resource');
    setEditingId(r.id);
    setFormError(null);
    setFormState({
      title: r.title,
      provider: r.provider,
      url: r.url,
      category: r.category,
      format: r.format,
      description: r.description,
    });
    setModalOpen(true);
  };

  const updateField = (key: string, value: string | boolean) => {
    setFormState((prev) => ({ ...prev, [key]: value }));
    setFormError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const str = (k: string) => String(formState[k] ?? '').trim();

    try {
      let cloudWarning: string | null = null;
      let successMsg = '';

      if (modalEntity === 'career') {
        if (!str('title') || !str('shortDescription') || !str('qualification')) {
          setFormError('Title, short description, and qualification are required.');
          return;
        }
        const existing = editingId ? careers.find((c) => c.id === editingId) : undefined;
        const payload: Omit<CareerRecord, 'id'> = {
          title: str('title'),
          category: str('category') as CareerCategory,
          shortDescription: str('shortDescription'),
          description: str('description') || str('shortDescription'),
          qualification: str('qualification'),
          technicalSkills: splitCsv(str('technicalSkills')),
          softSkills: splitCsv(str('softSkills')),
          opportunities: splitCsv(str('opportunities')),
          learningPath: str('learningPath')
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean),
          averageGrowthOutlook: str('averageGrowthOutlook'),
          featured: Boolean(formState.featured),
          recommendedCourseIds: existing?.recommendedCourseIds ?? [],
        };
        const saved = editingId
          ? dataService.updateCareer(editingId, payload)
          : dataService.createCareer(payload);
        successMsg = editingId ? `Updated career "${payload.title}".` : `Added career "${payload.title}".`;
        if (isCloudUser && saved) {
          try {
            await saveCareerToCloud(saved, !editingId);
          } catch (cloudErr) {
            cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud sync failed.';
          }
        }
      } else if (modalEntity === 'course') {
        if (!str('name') || !str('shortDescription') || !str('duration')) {
          setFormError('Course name, short description, and duration are required.');
          return;
        }
        if (str('learningResourceLink') && !/^https?:\/\//i.test(str('learningResourceLink'))) {
          setFormError('Learning resource link must start with https:// or http://.');
          return;
        }
        const existing = editingId ? courses.find((c) => c.id === editingId) : undefined;
        const payload: Omit<CourseRecord, 'id'> = {
          name: str('name'),
          category: str('category'),
          shortDescription: str('shortDescription'),
          description: str('description') || str('shortDescription'),
          duration: str('duration'),
          level: (str('level') || 'Beginner') as CourseRecord['level'],
          eligibility: str('eligibility'),
          skillsCovered: splitCsv(str('skillsCovered')),
          learningResourceIds: existing?.learningResourceIds ?? [],
          learningResourceLink: str('learningResourceLink') || undefined,
          certificationInfo: str('certificationInfo'),
          provider: str('provider'),
          popular: Boolean(formState.popular),
        };
        const saved = editingId
          ? dataService.updateCourse(editingId, payload)
          : dataService.createCourse(payload);
        successMsg = editingId ? `Updated course "${payload.name}".` : `Added course "${payload.name}".`;
        if (isCloudUser && saved) {
          try {
            await saveCourseToCloud(saved, !editingId, 'admin');
          } catch (cloudErr) {
            cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud sync failed.';
          }
        }
      } else if (modalEntity === 'job') {
        if (!str('title') || !str('company') || !str('deadline')) {
          setFormError('Job title, company, and deadline are required.');
          return;
        }
        if (!/^https?:\/\//i.test(str('applicationLink'))) {
          setFormError('Application or interview link must start with https:// or http://.');
          return;
        }
        const payload: Omit<JobRecord, 'id'> = {
          title: str('title'),
          company: str('company'),
          qualifications: str('qualifications'),
          skills: splitCsv(str('skills')),
          location: str('location'),
          workMode: (str('workMode') || 'Hybrid') as JobRecord['workMode'],
          type: (str('type') || 'Full-Time') as OpportunityType,
          deadline: str('deadline'),
          applicationLink: str('applicationLink'),
          description: str('description'),
          isSampleEntry: Boolean(formState.isSampleEntry),
          postedAt: new Date().toISOString().slice(0, 10),
        };
        const saved = editingId
          ? dataService.updateJob(editingId, payload)
          : dataService.createJob(payload);
        successMsg = editingId ? `Updated job "${payload.title}".` : `Added job "${payload.title}".`;
        if (isCloudUser && saved) {
          try {
            await saveJobToCloud(saved, !editingId, 'admin');
          } catch (cloudErr) {
            cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud sync failed.';
          }
        }
      } else if (modalEntity === 'internship') {
        if (!str('title') || !str('company') || !str('deadline')) {
          setFormError('Internship title, company, and deadline are required.');
          return;
        }
        if (!/^https?:\/\//i.test(str('applicationLink'))) {
          setFormError('Application link must start with https:// or http://.');
          return;
        }
        const payload: Omit<InternshipRecord, 'id'> = {
          title: str('title'),
          company: str('company'),
          qualifications: str('qualifications'),
          skills: splitCsv(str('skills')),
          location: str('location'),
          workMode: (str('workMode') || 'Remote') as InternshipRecord['workMode'],
          duration: str('duration'),
          stipendInfo: str('stipendInfo'),
          deadline: str('deadline'),
          applicationLink: str('applicationLink'),
          description: str('description'),
          isSampleEntry: Boolean(formState.isSampleEntry),
          postedAt: new Date().toISOString().slice(0, 10),
        };
        const saved = editingId
          ? dataService.updateInternship(editingId, payload)
          : dataService.createInternship(payload);
        successMsg = editingId
          ? `Updated internship "${payload.title}".`
          : `Added internship "${payload.title}".`;
        if (isCloudUser && saved) {
          try {
            await saveInternshipToCloud(saved, !editingId, 'admin');
          } catch (cloudErr) {
            cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud sync failed.';
          }
        }
      } else {
        if (!str('title') || !str('provider') || !/^https?:\/\//i.test(str('url'))) {
          setFormError('Title, provider, and a valid https:// URL are required.');
          return;
        }
        const payload: Omit<LearningResourceRecord, 'id'> = {
          title: str('title'),
          provider: str('provider'),
          url: str('url'),
          category: str('category'),
          format: (str('format') || 'Documentation') as LearningResourceRecord['format'],
          description: str('description'),
        };
        const saved = editingId
          ? dataService.updateLearningResource(editingId, payload)
          : dataService.createLearningResource(payload);
        successMsg = editingId ? `Updated resource "${payload.title}".` : `Added resource "${payload.title}".`;
        if (isCloudUser && saved) {
          try {
            await saveResourceToCloud(saved, !editingId);
          } catch (cloudErr) {
            cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud sync failed.';
          }
        }
      }

      if (cloudWarning) {
        flash('warning', `${successMsg} Saved locally, but cloud sync failed: ${cloudWarning}`);
      } else {
        flash('success', successMsg);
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
      const { entity, id, label } = deleteTarget;
      if (entity === 'career') dataService.deleteCareer(id);
      else if (entity === 'course') dataService.deleteCourse(id);
      else if (entity === 'job') dataService.deleteJob(id);
      else if (entity === 'internship') dataService.deleteInternship(id);
      else if (entity === 'resource') dataService.deleteLearningResource(id);
      else if (entity === 'message') dataService.deleteContactMessage(id);
      else if (entity === 'user') dataService.deleteUser(id);

      let cloudWarning: string | null = null;
      if (isCloudUser && entity !== 'user') {
        try {
          if (entity === 'career') await deleteCareerFromCloud(id);
          else if (entity === 'course') await deleteCourseFromCloud(id);
          else if (entity === 'job') await deleteJobFromCloud(id);
          else if (entity === 'internship') await deleteInternshipFromCloud(id);
          else if (entity === 'resource') await deleteResourceFromCloud(id);
          else if (entity === 'message') await deleteContactMessageFromCloud(id);
        } catch (cloudErr) {
          cloudWarning = cloudErr instanceof Error ? cloudErr.message : 'Cloud delete failed.';
        }
      }

      setDeleteTarget(null);
      if (cloudWarning) {
        flash('warning', `Deleted "${label}" locally, but cloud sync failed: ${cloudWarning}`);
      } else {
        flash('success', `Deleted "${label}".`);
      }
      reload();
    } catch (err) {
      setDeleteTarget(null);
      flash('danger', err instanceof Error ? err.message : 'Delete failed.');
    }
  };

  const toggleMessageStatus = async (id: string, current: 'New' | 'Reviewed') => {
    const nextStatus: 'New' | 'Reviewed' = current === 'New' ? 'Reviewed' : 'New';
    dataService.updateContactMessageStatus(id, nextStatus);
    if (isCloudUser) {
      try {
        await updateContactMessageStatusInCloud(id, nextStatus);
      } catch (cloudErr) {
        flash(
          'warning',
          `Updated message locally, but cloud sync failed: ${
            cloudErr instanceof Error ? cloudErr.message : 'check permissions.'
          }`
        );
      }
    }
    reload();
  };

  const navTabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'approvals', label: `Teacher Approvals (${stats.pendingTeachers})` },
    { id: 'careers', label: `Careers (${stats.careers})` },
    { id: 'courses', label: `Courses (${stats.courses})` },
    { id: 'jobs', label: `Jobs (${stats.jobs})` },
    { id: 'internships', label: `Internships (${stats.internships})` },
    { id: 'resources', label: `Resources (${stats.learningResources})` },
    { id: 'users', label: `Users (${allUsers.length})` },
    { id: 'messages', label: `Messages (${stats.contactMessages})` },
  ];

  return (
    <>
      <section className="cgp-page-header">
        <div className="container">
          <span className="cgp-kicker">Administrator Panel</span>
          <h1 className="cgp-page-title mb-1">Portal Management Dashboard</h1>
          <p className="cgp-section-lead">
            Signed in as {user?.name} ({user?.email}). Approve or reject Teacher / Placement accounts and manage all
            users, careers, courses, jobs, internships, and resources.
          </p>
        </div>
      </section>

      <section className="cgp-section pt-4">
        <div className="container">
          {/* Statistics Cards */}
          <div className="row g-3 mb-4">
            {[
              { label: 'Careers', value: stats.careers },
              { label: 'Courses', value: stats.courses },
              { label: 'Jobs', value: stats.jobs },
              { label: 'Internships', value: stats.internships },
              { label: 'Students', value: stats.students },
              { label: 'Teachers', value: stats.teachers },
              { label: 'Pending Teachers', value: stats.pendingTeachers },
              { label: 'Quiz Attempts', value: stats.quizAttempts },
            ].map((item) => (
              <div key={item.label} className="col-6 col-md-3">
                <div className="cgp-card p-3">
                  <div className="cgp-stat-value">{item.value}</div>
                  <div className="cgp-stat-label">{item.label}</div>
                </div>
              </div>
            ))}
          </div>

          {banner && (
            <InlineNotice variant={banner.type} className="mb-3">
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

          {/* Tab Navigation */}
          <div className="cgp-filter-bar mb-4" role="tablist" aria-label="Admin sections">
            {navTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={activeTab === tab.id}
                className={`cgp-filter-btn ${activeTab === tab.id ? 'active' : ''}`}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="row g-4">
              <div className="col-12 col-lg-6">
                <div className="cgp-card p-4">
                  <h2 className="h5 fw-bold mb-3">Quick Actions</h2>
                  <div className="d-flex flex-wrap gap-2">
                    <button type="button" className="btn-cgp-primary" onClick={() => setActiveTab('approvals')}>
                      <UserCheck size={16} /> Review Teachers ({stats.pendingTeachers} pending)
                    </button>
                    <button type="button" className="btn-cgp-secondary" onClick={() => openCreateModal('career')}>
                      <Plus size={16} /> Add Career
                    </button>
                    <button type="button" className="btn-cgp-secondary" onClick={() => openCreateModal('course')}>
                      <Plus size={16} /> Add Course
                    </button>
                    <button type="button" className="btn-cgp-secondary" onClick={() => openCreateModal('job')}>
                      <Plus size={16} /> Add Job
                    </button>
                    <button type="button" className="btn-cgp-secondary" onClick={() => openCreateModal('internship')}>
                      <Plus size={16} /> Add Internship
                    </button>
                    <button type="button" className="btn-cgp-secondary" onClick={() => openCreateModal('resource')}>
                      <Plus size={16} /> Add Resource
                    </button>
                  </div>
                  {isCloudUser && (
                    <div className="d-flex flex-wrap gap-2 mt-3 pt-3 border-top">
                      <button
                        type="button"
                        className="btn-cgp-primary"
                        onClick={handleSyncSampleCatalog}
                        disabled={syncingCatalog || syncingCloud}
                      >
                        <CloudUpload size={16} />{' '}
                        {syncingCatalog ? 'Syncing Catalog...' : 'Sync Sample Catalog to Cloud'}
                      </button>
                      <button
                        type="button"
                        className="btn-cgp-secondary"
                        onClick={handleRefreshCloud}
                        disabled={syncingCloud || syncingCatalog}
                      >
                        <RefreshCw size={16} /> Refresh Cloud Data
                      </button>
                    </div>
                  )}
                </div>
              </div>
              <div className="col-12 col-lg-6">
                <div className="cgp-card p-4">
                  <h2 className="h5 fw-bold mb-3">Recent Quiz Attempts ({quizResults.length})</h2>
                  {quizResults.length === 0 ? (
                    <p className="small text-secondary mb-0">
                      No quiz attempts have been saved by students yet.
                    </p>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {quizResults.slice(0, 4).map((qr) => (
                        <div key={qr.id} className="pb-2 border-bottom small">
                          <div className="fw-semibold">{qr.userName}</div>
                          <div className="text-secondary tabular-nums">
                            {new Date(qr.takenAt).toLocaleDateString()} · Top:{' '}
                            {qr.topCareers.map((t) => t.careerTitle).join(', ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TEACHER APPROVALS */}
          {activeTab === 'approvals' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom">
                <h2 className="h5 fw-bold mb-0">Teacher / Placement Account Approvals</h2>
                <p className="small text-secondary mb-0">
                  Approve registered teachers so they can sign in and post jobs, interview links, and courses.
                </p>
              </div>
              {teachers.length === 0 ? (
                <div className="p-4">
                  <EmptyState
                    title="No teacher accounts registered"
                    description="New Teacher / Placement registrations will appear here for review."
                  />
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table cgp-table mb-0">
                    <thead>
                      <tr>
                        <th>Teacher Name</th>
                        <th>Email</th>
                        <th>Department</th>
                        <th>Employee ID</th>
                        <th>Status</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {teachers.map((t) => {
                        const status = t.approvalStatus ?? 'approved';
                        return (
                          <tr key={t.id}>
                            <td className="fw-semibold">{t.name}</td>
                            <td>{t.email}</td>
                            <td>{t.department || '—'}</td>
                            <td className="font-mono-data">{t.employeeId || '—'}</td>
                            <td className="text-nowrap">
                              <span
                                className={
                                  status === 'approved'
                                    ? 'text-success fw-semibold'
                                    : status === 'rejected'
                                    ? 'text-danger fw-semibold'
                                    : 'cgp-meta-warn'
                                }
                              >
                                {status === 'approved'
                                  ? 'Approved'
                                  : status === 'rejected'
                                  ? 'Rejected'
                                  : 'Pending'}
                              </span>
                            </td>
                            <td className="text-end text-nowrap">
                              {status !== 'approved' && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-success me-2"
                                  onClick={() => setTeacherStatus(t.id, t.name, 'approved')}
                                >
                                  <UserCheck size={14} className="me-1" /> Approve
                                </button>
                              )}
                              {status !== 'rejected' && (
                                <button
                                  type="button"
                                  className="btn btn-sm btn-outline-danger"
                                  onClick={() => setTeacherStatus(t.id, t.name, 'rejected')}
                                >
                                  <Ban size={14} className="me-1" /> Reject
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CAREERS CRUD */}
          {activeTab === 'careers' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
                <h2 className="h5 fw-bold mb-0">Manage Careers</h2>
                <button type="button" className="btn-cgp-primary py-2 px-3" onClick={() => openCreateModal('career')}>
                  <Plus size={16} /> Add Career
                </button>
              </div>
              <div className="table-responsive">
                <table className="table cgp-table mb-0">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Featured</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {careers.map((c) => (
                      <tr key={c.id}>
                        <td className="fw-semibold">{c.title}</td>
                        <td>{c.category}</td>
                        <td>{c.featured ? 'Yes' : 'No'}</td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditCareer(c)}>
                            <Pencil size={14} className="me-1" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget({ entity: 'career', id: c.id, label: c.title })}
                          >
                            <Trash2 size={14} className="me-1" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* COURSES CRUD */}
          {activeTab === 'courses' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
                <h2 className="h5 fw-bold mb-0">Manage All Courses</h2>
                <button type="button" className="btn-cgp-primary py-2 px-3" onClick={() => openCreateModal('course')}>
                  <Plus size={16} /> Add Course
                </button>
              </div>
              <div className="table-responsive">
                <table className="table cgp-table mb-0">
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th>Added By</th>
                      <th>Level</th>
                      <th>Duration</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {courses.map((c) => (
                      <tr key={c.id}>
                        <td className="fw-semibold">{c.name}</td>
                        <td className="small text-secondary">
                          {c.createdByRole === 'teacher'
                            ? `Teacher: ${c.createdByName || 'Placement Cell'}`
                            : 'Portal Seed / Admin'}
                        </td>
                        <td>{c.level}</td>
                        <td className="tabular-nums">{c.duration}</td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditCourse(c)}>
                            <Pencil size={14} className="me-1" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget({ entity: 'course', id: c.id, label: c.name })}
                          >
                            <Trash2 size={14} className="me-1" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* JOBS CRUD */}
          {activeTab === 'jobs' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
                <h2 className="h5 fw-bold mb-0">Manage All Jobs & Interview Links</h2>
                <button type="button" className="btn-cgp-primary py-2 px-3" onClick={() => openCreateModal('job')}>
                  <Plus size={16} /> Add Job
                </button>
              </div>
              <div className="table-responsive">
                <table className="table cgp-table mb-0">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Company</th>
                      <th>Type</th>
                      <th>Posted By</th>
                      <th>Deadline</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {jobs.map((j) => (
                      <tr key={j.id}>
                        <td className="fw-semibold">{j.title}</td>
                        <td>{j.company}</td>
                        <td className="text-nowrap">{j.type}</td>
                        <td className="small text-secondary">
                          {j.createdByRole === 'teacher'
                            ? `Teacher: ${j.createdByName || 'Placement Cell'}`
                            : 'Sample / Admin'}
                        </td>
                        <td className="tabular-nums text-nowrap">{j.deadline}</td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditJob(j)}>
                            <Pencil size={14} className="me-1" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget({ entity: 'job', id: j.id, label: j.title })}
                          >
                            <Trash2 size={14} className="me-1" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INTERNSHIPS CRUD */}
          {activeTab === 'internships' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
                <h2 className="h5 fw-bold mb-0">Manage Internships</h2>
                <button type="button" className="btn-cgp-primary py-2 px-3" onClick={() => openCreateModal('internship')}>
                  <Plus size={16} /> Add Internship
                </button>
              </div>
              <div className="table-responsive">
                <table className="table cgp-table mb-0">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Company</th>
                      <th>Duration</th>
                      <th>Deadline</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {internships.map((i) => (
                      <tr key={i.id}>
                        <td className="fw-semibold">{i.title}</td>
                        <td>{i.company}</td>
                        <td className="tabular-nums">{i.duration}</td>
                        <td className="tabular-nums">{i.deadline}</td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditInternship(i)}>
                            <Pencil size={14} className="me-1" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget({ entity: 'internship', id: i.id, label: i.title })}
                          >
                            <Trash2 size={14} className="me-1" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* LEARNING RESOURCES CRUD */}
          {activeTab === 'resources' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom d-flex justify-content-between align-items-center">
                <h2 className="h5 fw-bold mb-0">Manage Learning Resources</h2>
                <button type="button" className="btn-cgp-primary py-2 px-3" onClick={() => openCreateModal('resource')}>
                  <Plus size={16} /> Add Resource
                </button>
              </div>
              <div className="table-responsive">
                <table className="table cgp-table mb-0">
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Provider</th>
                      <th>Category</th>
                      <th>Format</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resources.map((r) => (
                      <tr key={r.id}>
                        <td className="fw-semibold">{r.title}</td>
                        <td>{r.provider}</td>
                        <td>{r.category}</td>
                        <td>{r.format}</td>
                        <td className="text-end text-nowrap">
                          <button type="button" className="btn btn-sm btn-outline-primary me-2" onClick={() => openEditResource(r)}>
                            <Pencil size={14} className="me-1" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => setDeleteTarget({ entity: 'resource', id: r.id, label: r.title })}
                          >
                            <Trash2 size={14} className="me-1" /> Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ALL USERS MANAGEMENT */}
          {activeTab === 'users' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom">
                <h2 className="h5 fw-bold mb-0">Manage All Users ({allUsers.length})</h2>
              </div>
              <div className="table-responsive">
                <table className="table cgp-table mb-0">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Role</th>
                      <th>Department / Details</th>
                      <th>Status</th>
                      <th className="text-end">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allUsers.map((u) => {
                      const status = u.approvalStatus ?? 'approved';
                      return (
                        <tr key={u.id}>
                          <td className="fw-semibold">{u.name}</td>
                          <td>{u.email}</td>
                          <td className="text-capitalize">{u.role}</td>
                          <td className="small text-secondary">
                            {u.department || '—'}
                            {u.employeeId ? ` · ID: ${u.employeeId}` : u.yearOfStudy ? ` · ${u.yearOfStudy}` : ''}
                          </td>
                          <td className="text-capitalize small">{status}</td>
                          <td className="text-end text-nowrap">
                            {u.role === 'teacher' && status !== 'approved' && (
                              <button
                                type="button"
                                className="btn btn-sm btn-success me-2"
                                onClick={() => setTeacherStatus(u.id, u.name, 'approved')}
                              >
                                Approve
                              </button>
                            )}
                            {u.id !== user?.id && (
                              <button
                                type="button"
                                className="btn btn-sm btn-outline-danger"
                                onClick={() => setDeleteTarget({ entity: 'user', id: u.id, label: u.email })}
                              >
                                <Trash2 size={14} className="me-1" /> Delete
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CONTACT MESSAGES */}
          {activeTab === 'messages' && (
            <div className="cgp-card p-0 overflow-hidden">
              <div className="p-3 border-bottom">
                <h2 className="h5 fw-bold mb-0">Contact Messages ({messages.length})</h2>
              </div>
              {messages.length === 0 ? (
                <div className="p-4">
                  <EmptyState title="No messages yet" description="Inquiries submitted from the Contact page appear here." />
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="table cgp-table mb-0">
                    <thead>
                      <tr>
                        <th>Sender</th>
                        <th>Subject & Message</th>
                        <th>Status</th>
                        <th>Date</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {messages.map((m) => (
                        <tr key={m.id}>
                          <td>
                            <div className="fw-semibold">{m.name}</div>
                            <div className="small text-secondary">{m.email}</div>
                          </td>
                          <td style={{ maxWidth: 360 }}>
                            <div className="fw-semibold">{m.subject}</div>
                            <div className="small text-secondary">{m.message}</div>
                          </td>
                          <td className="text-nowrap">
                            <span className={m.status === 'New' ? 'cgp-meta-blue' : 'text-secondary'}>
                              {m.status}
                            </span>
                          </td>
                          <td className="tabular-nums text-nowrap">
                            {new Date(m.createdAt).toLocaleDateString()}
                          </td>
                          <td className="text-end text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary me-2"
                              onClick={() => toggleMessageStatus(m.id, m.status)}
                            >
                              <CheckCircle2 size={14} className="me-1" />
                              {m.status === 'New' ? 'Mark Reviewed' : 'Reopen'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-danger"
                              onClick={() => setDeleteTarget({ entity: 'message', id: m.id, label: m.subject })}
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

      {/* Add / Edit Entity Modal */}
      {modalOpen && (
        <div
          className="cgp-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalOpen(false)}
        >
          <div className="cgp-modal-panel p-4" onClick={(e) => e.stopPropagation()}>
            <div className="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
              <h3 className="h5 fw-bold mb-0 text-capitalize">
                {editingId ? `Edit ${modalEntity}` : `Add New ${modalEntity}`}
              </h3>
              <button
                type="button"
                className="btn btn-sm btn-light p-1"
                onClick={() => setModalOpen(false)}
                aria-label="Close form modal"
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
              {modalEntity === 'career' && (
                <>
                  <div className="col-12 col-md-7">
                    <label className="form-label">Career Title</label>
                    <input className="form-control" value={String(formState.title ?? '')} onChange={(e) => updateField('title', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-5">
                    <label className="form-label">Category</label>
                    <select className="form-select" value={String(formState.category ?? CAREER_CATEGORIES[0])} onChange={(e) => updateField('category', e.target.value)}>
                      {CAREER_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label">Short Description</label>
                    <input className="form-control" value={String(formState.shortDescription ?? '')} onChange={(e) => updateField('shortDescription', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Full Description</label>
                    <textarea rows={3} className="form-control" value={String(formState.description ?? '')} onChange={(e) => updateField('description', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Qualification</label>
                    <input className="form-control" value={String(formState.qualification ?? '')} onChange={(e) => updateField('qualification', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Technical Skills (comma-separated)</label>
                    <input className="form-control" value={String(formState.technicalSkills ?? '')} onChange={(e) => updateField('technicalSkills', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Soft Skills (comma-separated)</label>
                    <input className="form-control" value={String(formState.softSkills ?? '')} onChange={(e) => updateField('softSkills', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Opportunities (comma-separated)</label>
                    <input className="form-control" value={String(formState.opportunities ?? '')} onChange={(e) => updateField('opportunities', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Recommended Learning Path (one step per line)</label>
                    <textarea rows={3} className="form-control" value={String(formState.learningPath ?? '')} onChange={(e) => updateField('learningPath', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <div className="form-check">
                      <input id="career-featured" type="checkbox" className="form-check-input" checked={Boolean(formState.featured)} onChange={(e) => updateField('featured', e.target.checked)} />
                      <label htmlFor="career-featured" className="form-check-label">Feature on Home page</label>
                    </div>
                  </div>
                </>
              )}

              {modalEntity === 'course' && (
                <>
                  <div className="col-12 col-md-7">
                    <label className="form-label">Course Name</label>
                    <input className="form-control" value={String(formState.name ?? '')} onChange={(e) => updateField('name', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-5">
                    <label className="form-label">Category</label>
                    <input className="form-control" value={String(formState.category ?? '')} onChange={(e) => updateField('category', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Duration</label>
                    <input className="form-control" value={String(formState.duration ?? '')} onChange={(e) => updateField('duration', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Level</label>
                    <select className="form-select" value={String(formState.level ?? 'Beginner')} onChange={(e) => updateField('level', e.target.value)}>
                      <option value="Beginner">Beginner</option>
                      <option value="Intermediate">Intermediate</option>
                      <option value="Advanced">Advanced</option>
                    </select>
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Provider</label>
                    <input className="form-control" value={String(formState.provider ?? '')} onChange={(e) => updateField('provider', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Short Description</label>
                    <input className="form-control" value={String(formState.shortDescription ?? '')} onChange={(e) => updateField('shortDescription', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Full Description</label>
                    <textarea rows={3} className="form-control" value={String(formState.description ?? '')} onChange={(e) => updateField('description', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Eligibility</label>
                    <input className="form-control" value={String(formState.eligibility ?? '')} onChange={(e) => updateField('eligibility', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Skills Covered (comma-separated)</label>
                    <input className="form-control" value={String(formState.skillsCovered ?? '')} onChange={(e) => updateField('skillsCovered', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Learning Resource Link (optional URL)</label>
                    <input type="url" className="form-control" value={String(formState.learningResourceLink ?? '')} onChange={(e) => updateField('learningResourceLink', e.target.value)} placeholder="https://..." />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Certification Info</label>
                    <input className="form-control" value={String(formState.certificationInfo ?? '')} onChange={(e) => updateField('certificationInfo', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <div className="form-check">
                      <input id="course-popular" type="checkbox" className="form-check-input" checked={Boolean(formState.popular)} onChange={(e) => updateField('popular', e.target.checked)} />
                      <label htmlFor="course-popular" className="form-check-label">Mark as Popular Course</label>
                    </div>
                  </div>
                </>
              )}

              {(modalEntity === 'job' || modalEntity === 'internship') && (
                <>
                  <div className="col-12 col-md-7">
                    <label className="form-label">Role Title</label>
                    <input className="form-control" value={String(formState.title ?? '')} onChange={(e) => updateField('title', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-5">
                    <label className="form-label">Company</label>
                    <input className="form-control" value={String(formState.company ?? '')} onChange={(e) => updateField('company', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Location</label>
                    <input className="form-control" value={String(formState.location ?? '')} onChange={(e) => updateField('location', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-4">
                    <label className="form-label">Work Mode</label>
                    <select className="form-select" value={String(formState.workMode ?? 'Remote')} onChange={(e) => updateField('workMode', e.target.value)}>
                      <option value="Remote">Remote</option>
                      <option value="Hybrid">Hybrid</option>
                      <option value="On-site">On-site</option>
                    </select>
                  </div>
                  {modalEntity === 'job' ? (
                    <div className="col-12 col-md-4">
                      <label className="form-label">Entry Type</label>
                      <select className="form-select" value={String(formState.type ?? 'Full-Time')} onChange={(e) => updateField('type', e.target.value)}>
                        <option value="Internship">Internship</option>
                        <option value="Full-Time">Full-Time</option>
                        <option value="Part-Time">Part-Time</option>
                        <option value="Campus Placement">Campus Placement</option>
                        <option value="Interview Link">Interview Link</option>
                      </select>
                    </div>
                  ) : (
                    <div className="col-12 col-md-4">
                      <label className="form-label">Duration</label>
                      <input className="form-control" value={String(formState.duration ?? '')} onChange={(e) => updateField('duration', e.target.value)} />
                    </div>
                  )}
                  <div className="col-12 col-md-6">
                    <label className="form-label">Deadline</label>
                    <input type="date" className="form-control" value={String(formState.deadline ?? '')} onChange={(e) => updateField('deadline', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Application or Interview Link</label>
                    <input type="url" className="form-control" value={String(formState.applicationLink ?? '')} onChange={(e) => updateField('applicationLink', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Qualifications</label>
                    <input className="form-control" value={String(formState.qualifications ?? '')} onChange={(e) => updateField('qualifications', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Skills (comma-separated)</label>
                    <input className="form-control" value={String(formState.skills ?? '')} onChange={(e) => updateField('skills', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea rows={2} className="form-control" value={String(formState.description ?? '')} onChange={(e) => updateField('description', e.target.value)} />
                  </div>
                </>
              )}

              {modalEntity === 'resource' && (
                <>
                  <div className="col-12 col-md-7">
                    <label className="form-label">Resource Title</label>
                    <input className="form-control" value={String(formState.title ?? '')} onChange={(e) => updateField('title', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-5">
                    <label className="form-label">Provider</label>
                    <input className="form-control" value={String(formState.provider ?? '')} onChange={(e) => updateField('provider', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Category</label>
                    <input className="form-control" value={String(formState.category ?? '')} onChange={(e) => updateField('category', e.target.value)} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label">Format</label>
                    <select className="form-select" value={String(formState.format ?? 'Documentation')} onChange={(e) => updateField('format', e.target.value)}>
                      <option value="Documentation">Documentation</option>
                      <option value="Course">Course</option>
                      <option value="Interactive Guide">Interactive Guide</option>
                      <option value="Practice Platform">Practice Platform</option>
                      <option value="Video Series">Video Series</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label">URL</label>
                    <input type="url" className="form-control" value={String(formState.url ?? '')} onChange={(e) => updateField('url', e.target.value)} />
                  </div>
                  <div className="col-12">
                    <label className="form-label">Description</label>
                    <textarea rows={2} className="form-control" value={String(formState.description ?? '')} onChange={(e) => updateField('description', e.target.value)} />
                  </div>
                </>
              )}

              <div className="col-12 d-flex justify-content-end gap-2 pt-3 border-top">
                <button type="button" className="btn-cgp-secondary" onClick={() => setModalOpen(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn-cgp-primary">
                  {editingId ? 'Save Changes' : 'Create Entry'}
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
            ? `Are you sure you want to permanently remove "${deleteTarget.label}"? This action cannot be undone.`
            : ''
        }
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
