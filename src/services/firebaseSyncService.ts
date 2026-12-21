/**
 * Firestore Cloud Sync Service.
 *
 * Syncs the portal's records with Cloud Firestore using the deployed security rules,
 * bounded queries (limit(50)), strict schema compliance matching firebase-blueprint.json,
 * and structured error reporting via handleFirestoreError.
 */

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ApprovalStatus,
  CareerRecord,
  ContactMessageRecord,
  CourseRecord,
  InternshipRecord,
  JobRecord,
  LearningResourceRecord,
  QuizResultRecord,
  SessionUser,
  SkillRecord,
  UserRole,
} from '../types/models';
import {
  SEED_CAREERS,
  SEED_COURSES,
  SEED_INTERNSHIPS,
  SEED_JOBS,
  SEED_LEARNING_RESOURCES,
  SEED_SKILLS,
} from '../data/seedData';

const BOOTSTRAP_ADMIN_EMAIL = 'tejaswinikv579@gmail.com';
const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const SAFE_URL_REGEX = /^https?:\/\/.+/i;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned && SAFE_ID_REGEX.test(cleaned) ? cleaned : `doc-${Date.now()}`;
}

function clampStr(val: string | undefined, maxLen: number): string {
  return (val ?? '').trim().slice(0, maxLen);
}

function clampList(list: string[] | undefined, maxItems: number): string[] {
  return (list ?? []).map((s) => String(s).trim()).filter(Boolean).slice(0, maxItems);
}

function safeUrl(raw: string | undefined, fallback = 'https://www.linkedin.com/jobs'): string {
  const trimmed = (raw ?? '').trim();
  return SAFE_URL_REGEX.test(trimmed) ? trimmed.slice(0, 500) : fallback;
}

function isCloudActive(): boolean {
  return Boolean(auth.currentUser);
}

/**
 * Ensures a Firestore profile exists in `/users/{uid}` for a Google-authenticated user.
 * Enforces self-assigned role protection: non-admins default to 'student' (approved)
 * or 'teacher' (pending admin approval).
 */
export async function ensureFirebaseUserProfile(
  fbUser: FirebaseUser,
  requestedRole: UserRole
): Promise<{ user?: SessionUser; error?: string }> {
  const uid = fbUser.uid;
  const path = `users/${uid}`;

  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const data = snap.data();
      const role = (data.role ?? 'student') as UserRole;
      const approvalStatus = (data.approvalStatus ?? 'approved') as ApprovalStatus;

      if (role !== requestedRole) {
        const labels: Record<UserRole, string> = {
          student: 'Student',
          teacher: 'Teacher / Placement',
          admin: 'Admin',
        };
        return {
          error: `Your Google account is registered as ${labels[role]}. Please select the ${labels[role]} role to sign in.`,
        };
      }

      if (role === 'teacher' && approvalStatus === 'pending') {
        return { error: 'Your account is awaiting admin approval' };
      }
      if (role === 'teacher' && approvalStatus === 'rejected') {
        return { error: 'Your teacher account was rejected by the administrator. Please contact support.' };
      }

      return {
        user: {
          id: uid,
          name: String(data.name ?? fbUser.displayName ?? 'Portal User'),
          email: String(data.email ?? fbUser.email ?? ''),
          role,
          department: data.department ? String(data.department) : undefined,
          yearOfStudy: data.yearOfStudy ? String(data.yearOfStudy) : undefined,
          employeeId: data.employeeId ? String(data.employeeId) : undefined,
          approvalStatus,
          createdAt: new Date().toISOString(),
        },
      };
    }

    // Creating profile for first-time Google user
    const isBootstrapAdmin =
      fbUser.emailVerified && fbUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

    if (requestedRole === 'admin' && !isBootstrapAdmin) {
      return {
        error: 'Only authorized administrator accounts can sign in as Admin.',
      };
    }

    const assignedRole: UserRole = isBootstrapAdmin && requestedRole === 'admin'
      ? 'admin'
      : requestedRole === 'teacher'
      ? 'teacher'
      : 'student';

    const approvalStatus: ApprovalStatus = assignedRole === 'teacher' ? 'pending' : 'approved';
    const profilePayload = {
      uid,
      name: clampStr(fbUser.displayName || fbUser.email?.split('@')[0] || 'Portal User', 120),
      email: clampStr(fbUser.email || '', 200),
      role: assignedRole,
      approvalStatus,
      department: assignedRole === 'admin' ? 'Portal Management' : 'General Studies',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    await setDoc(ref, profilePayload);

    if (approvalStatus === 'pending') {
      return { error: 'Your account is awaiting admin approval' };
    }

    return {
      user: {
        id: uid,
        name: profilePayload.name,
        email: profilePayload.email,
        role: assignedRole,
        department: profilePayload.department,
        approvalStatus,
        createdAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export interface CloudSnapshotPayload {
  careers: CareerRecord[];
  courses: CourseRecord[];
  jobs: JobRecord[];
  internships: InternshipRecord[];
  skills: SkillRecord[];
  learning_resources: LearningResourceRecord[];
  quiz_results?: QuizResultRecord[];
  contact_messages?: ContactMessageRecord[];
  users?: SessionUser[];
}

/**
 * Fetches portal catalog collections with strict visibility filter + limit(50).
 * Fetches private collections (users, contact_messages, quiz_results) strictly per role.
 */
export async function fetchPortalDataFromCloud(sessionUser: SessionUser): Promise<CloudSnapshotPayload | null> {
  if (!isCloudActive()) return null;

  const listPortalCollection = async <T,>(colName: string): Promise<T[]> => {
    try {
      const q = query(
        collection(db, colName),
        where('visibility', '==', 'portal'),
        limit(50)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => ({ ...(d.data() as T), id: d.id }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, colName);
    }
  };

  const [careers, courses, jobs, internships, skills, learning_resources] = await Promise.all([
    listPortalCollection<CareerRecord>('careers'),
    listPortalCollection<CourseRecord>('courses'),
    listPortalCollection<JobRecord>('jobs'),
    listPortalCollection<InternshipRecord>('internships'),
    listPortalCollection<SkillRecord>('skills'),
    listPortalCollection<LearningResourceRecord>('learning_resources'),
  ]);

  const result: CloudSnapshotPayload = {
    careers,
    courses,
    jobs,
    internships,
    skills,
    learning_resources,
  };

  if (sessionUser.role === 'student') {
    try {
      const q = query(
        collection(db, 'quiz_results'),
        where('userId', '==', sessionUser.id),
        limit(25)
      );
      const snap = await getDocs(q);
      result.quiz_results = snap.docs.map((d) => ({ ...(d.data() as QuizResultRecord), id: d.id }));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'quiz_results');
    }
  } else if (sessionUser.role === 'admin') {
    try {
      const [quizSnap, msgSnap, userSnap] = await Promise.all([
        getDocs(query(collection(db, 'quiz_results'), limit(50))),
        getDocs(query(collection(db, 'contact_messages'), limit(50))),
        getDocs(query(collection(db, 'users'), limit(50))),
      ]);
      result.quiz_results = quizSnap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          ...(data as unknown as QuizResultRecord),
          id: d.id,
          takenAt:
            typeof data.takenAt === 'string'
              ? data.takenAt
              : data.createdAt && typeof (data.createdAt as { toDate?: () => Date }).toDate === 'function'
              ? (data.createdAt as { toDate: () => Date }).toDate().toISOString()
              : new Date().toISOString(),
        };
      });
      result.contact_messages = msgSnap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const rawCreated = data.createdAt;
        const createdAtIso =
          typeof rawCreated === 'string'
            ? rawCreated
            : rawCreated && typeof (rawCreated as { toDate?: () => Date }).toDate === 'function'
            ? (rawCreated as { toDate: () => Date }).toDate().toISOString()
            : new Date().toISOString();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          email: String(data.email ?? ''),
          subject: String(data.subject ?? ''),
          message: String(data.message ?? ''),
          status: (data.status === 'Reviewed' ? 'Reviewed' : 'New') as 'New' | 'Reviewed',
          createdAt: createdAtIso,
        };
      });
      result.users = userSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name ?? ''),
          email: String(data.email ?? ''),
          role: (data.role ?? 'student') as UserRole,
          department: data.department ? String(data.department) : undefined,
          yearOfStudy: data.yearOfStudy ? String(data.yearOfStudy) : undefined,
          employeeId: data.employeeId ? String(data.employeeId) : undefined,
          approvalStatus: (data.approvalStatus ?? 'approved') as ApprovalStatus,
          createdAt: new Date().toISOString(),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'admin_collections');
    }
  }

  return result;
}

// ---------------- Cloud Write Mirrors ----------------

export async function saveCareerToCloud(record: CareerRecord, isNew: boolean): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeId(record.id);
  const path = `careers/${id}`;
  try {
    const ref = doc(db, 'careers', id);
    const body = {
      title: clampStr(record.title, 120),
      category: record.category,
      shortDescription: clampStr(record.shortDescription, 400),
      description: clampStr(record.description, 2500),
      qualification: clampStr(record.qualification, 400),
      technicalSkills: clampList(record.technicalSkills, 20),
      softSkills: clampList(record.softSkills, 20),
      opportunities: clampList(record.opportunities, 20),
      learningPath: clampList(record.learningPath, 20),
      averageGrowthOutlook: clampStr(record.averageGrowthOutlook, 400),
      featured: Boolean(record.featured),
      recommendedCourseIds: clampList(record.recommendedCourseIds, 20),
      visibility: 'portal',
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, { ...body, createdByUserId: auth.currentUser.uid, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, body);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCareerFromCloud(id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `careers/${sanitizeId(id)}`;
  try {
    await deleteDoc(doc(db, 'careers', sanitizeId(id)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveCourseToCloud(record: CourseRecord, isNew: boolean, role: UserRole): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeId(record.id);
  const path = `courses/${id}`;
  try {
    const ref = doc(db, 'courses', id);
    const base: Record<string, unknown> = {
      name: clampStr(record.name, 150),
      category: clampStr(record.category, 80),
      shortDescription: clampStr(record.shortDescription, 400),
      description: clampStr(record.description, 2500),
      duration: clampStr(record.duration, 60),
      level: record.level,
      eligibility: clampStr(record.eligibility, 400),
      skillsCovered: clampList(record.skillsCovered, 25),
      learningResourceIds: clampList(record.learningResourceIds, 20),
      certificationInfo: clampStr(record.certificationInfo, 600),
      provider: clampStr(record.provider, 150),
      popular: Boolean(record.popular),
      visibility: 'portal',
      updatedAt: serverTimestamp(),
    };
    if (record.learningResourceLink && SAFE_URL_REGEX.test(record.learningResourceLink)) {
      base.learningResourceLink = clampStr(record.learningResourceLink, 500);
    }
    if (isNew) {
      await setDoc(ref, {
        ...base,
        createdByUserId: auth.currentUser.uid,
        createdByRole: role === 'admin' ? 'admin' : 'teacher',
        createdByName: clampStr(record.createdByName || auth.currentUser.displayName || 'Portal Staff', 120),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, base);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCourseFromCloud(id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `courses/${sanitizeId(id)}`;
  try {
    await deleteDoc(doc(db, 'courses', sanitizeId(id)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveJobToCloud(record: JobRecord, isNew: boolean, role: UserRole): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeId(record.id);
  const path = `jobs/${id}`;
  try {
    const ref = doc(db, 'jobs', id);
    const base = {
      title: clampStr(record.title, 150),
      company: clampStr(record.company, 150),
      qualifications: clampStr(record.qualifications, 400),
      skills: clampList(record.skills, 20),
      location: clampStr(record.location, 120),
      workMode: record.workMode,
      type: record.type,
      deadline: clampStr(record.deadline, 30),
      applicationLink: safeUrl(record.applicationLink),
      description: clampStr(record.description, 2000),
      isSampleEntry: Boolean(record.isSampleEntry),
      postedAt: clampStr(record.postedAt, 30),
      visibility: 'portal',
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...base,
        createdByUserId: auth.currentUser.uid,
        createdByRole: role === 'admin' ? 'admin' : 'teacher',
        createdByName: clampStr(record.createdByName || auth.currentUser.displayName || 'Portal Staff', 120),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, base);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteJobFromCloud(id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `jobs/${sanitizeId(id)}`;
  try {
    await deleteDoc(doc(db, 'jobs', sanitizeId(id)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveInternshipToCloud(
  record: InternshipRecord,
  isNew: boolean,
  role: UserRole
): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeId(record.id);
  const path = `internships/${id}`;
  try {
    const ref = doc(db, 'internships', id);
    const base = {
      title: clampStr(record.title, 150),
      company: clampStr(record.company, 150),
      qualifications: clampStr(record.qualifications, 400),
      skills: clampList(record.skills, 20),
      location: clampStr(record.location, 120),
      workMode: record.workMode,
      duration: clampStr(record.duration, 60),
      stipendInfo: clampStr(record.stipendInfo, 200),
      deadline: clampStr(record.deadline, 30),
      applicationLink: safeUrl(record.applicationLink, 'https://internshala.com'),
      description: clampStr(record.description, 2000),
      isSampleEntry: Boolean(record.isSampleEntry),
      postedAt: clampStr(record.postedAt, 30),
      visibility: 'portal',
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, {
        ...base,
        createdByUserId: auth.currentUser.uid,
        createdByRole: role === 'admin' ? 'admin' : 'teacher',
        createdByName: clampStr(record.createdByName || auth.currentUser.displayName || 'Portal Staff', 120),
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, base);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteInternshipFromCloud(id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `internships/${sanitizeId(id)}`;
  try {
    await deleteDoc(doc(db, 'internships', sanitizeId(id)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveResourceToCloud(record: LearningResourceRecord, isNew: boolean): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeId(record.id);
  const path = `learning_resources/${id}`;
  try {
    const ref = doc(db, 'learning_resources', id);
    const body = {
      title: clampStr(record.title, 150),
      provider: clampStr(record.provider, 120),
      url: safeUrl(record.url),
      category: clampStr(record.category, 80),
      format: record.format,
      description: clampStr(record.description, 800),
      visibility: 'portal',
      updatedAt: serverTimestamp(),
    };
    if (isNew) {
      await setDoc(ref, { ...body, createdByUserId: auth.currentUser.uid, createdAt: serverTimestamp() });
    } else {
      await updateDoc(ref, body);
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteResourceFromCloud(id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `learning_resources/${sanitizeId(id)}`;
  try {
    await deleteDoc(doc(db, 'learning_resources', sanitizeId(id)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveQuizResultToCloud(record: QuizResultRecord): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeId(record.id);
  const path = `quiz_results/${id}`;
  try {
    await setDoc(doc(db, 'quiz_results', id), {
      userId: auth.currentUser.uid,
      userName: clampStr(record.userName, 120),
      userEmail: clampStr(auth.currentUser.email || record.userEmail, 200),
      takenAt: clampStr(record.takenAt, 40),
      answers: record.answers,
      topCareers: record.topCareers.slice(0, 3),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function saveContactMessageToCloud(record: ContactMessageRecord): Promise<void> {
  if (!auth.currentUser) return;
  const id = sanitizeId(record.id);
  const path = `contact_messages/${id}`;
  try {
    await setDoc(doc(db, 'contact_messages', id), {
      senderUid: auth.currentUser.uid,
      name: clampStr(record.name, 120),
      email: clampStr(auth.currentUser.email || record.email, 200),
      subject: clampStr(record.subject, 180),
      message: clampStr(record.message, 2000),
      status: 'New',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateContactMessageStatusInCloud(id: string, status: 'New' | 'Reviewed'): Promise<void> {
  if (!auth.currentUser) return;
  const path = `contact_messages/${sanitizeId(id)}`;
  try {
    await updateDoc(doc(db, 'contact_messages', sanitizeId(id)), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteContactMessageFromCloud(id: string): Promise<void> {
  if (!auth.currentUser) return;
  const path = `contact_messages/${sanitizeId(id)}`;
  try {
    await deleteDoc(doc(db, 'contact_messages', sanitizeId(id)));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function updateTeacherApprovalInCloud(userId: string, status: ApprovalStatus): Promise<void> {
  if (!auth.currentUser) return;
  const path = `users/${sanitizeId(userId)}`;
  try {
    await updateDoc(doc(db, 'users', sanitizeId(userId)), {
      approvalStatus: status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

/**
 * Explicit admin-only action to push initial sample catalog docs to Firestore.
 * Guarded behind an explicit button click (never runs automatically on mount).
 */
export async function syncSampleCatalogToCloud(): Promise<number> {
  if (!auth.currentUser) throw new Error('Sign in with Google as Admin to sync to Firestore.');
  const uid = auth.currentUser.uid;
  const name = clampStr(auth.currentUser.displayName || 'Portal Administrator', 120);
  const batch = writeBatch(db);
  let count = 0;

  try {
    SEED_CAREERS.slice(0, 9).forEach((c) => {
      batch.set(doc(db, 'careers', sanitizeId(c.id)), {
        title: c.title,
        category: c.category,
        shortDescription: clampStr(c.shortDescription, 400),
        description: clampStr(c.description, 2500),
        qualification: clampStr(c.qualification, 400),
        technicalSkills: clampList(c.technicalSkills, 20),
        softSkills: clampList(c.softSkills, 20),
        opportunities: clampList(c.opportunities, 20),
        learningPath: clampList(c.learningPath, 20),
        averageGrowthOutlook: clampStr(c.averageGrowthOutlook, 400),
        featured: c.featured,
        recommendedCourseIds: clampList(c.recommendedCourseIds, 20),
        visibility: 'portal',
        createdByUserId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    });

    SEED_COURSES.slice(0, 8).forEach((c) => {
      batch.set(doc(db, 'courses', sanitizeId(c.id)), {
        name: c.name,
        category: c.category,
        shortDescription: clampStr(c.shortDescription, 400),
        description: clampStr(c.description, 2500),
        duration: c.duration,
        level: c.level,
        eligibility: clampStr(c.eligibility, 400),
        skillsCovered: clampList(c.skillsCovered, 25),
        learningResourceIds: clampList(c.learningResourceIds, 20),
        certificationInfo: clampStr(c.certificationInfo, 600),
        provider: clampStr(c.provider, 150),
        popular: c.popular,
        visibility: 'portal',
        createdByUserId: uid,
        createdByRole: 'admin',
        createdByName: name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    });

    SEED_JOBS.slice(0, 6).forEach((j) => {
      batch.set(doc(db, 'jobs', sanitizeId(j.id)), {
        title: j.title,
        company: j.company,
        qualifications: clampStr(j.qualifications, 400),
        skills: clampList(j.skills, 20),
        location: j.location,
        workMode: j.workMode,
        type: j.type,
        deadline: j.deadline,
        applicationLink: safeUrl(j.applicationLink),
        description: clampStr(j.description, 2000),
        isSampleEntry: j.isSampleEntry,
        postedAt: j.postedAt,
        visibility: 'portal',
        createdByUserId: uid,
        createdByRole: 'admin',
        createdByName: name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    });

    SEED_INTERNSHIPS.slice(0, 5).forEach((i) => {
      batch.set(doc(db, 'internships', sanitizeId(i.id)), {
        title: i.title,
        company: i.company,
        qualifications: clampStr(i.qualifications, 400),
        skills: clampList(i.skills, 20),
        location: i.location,
        workMode: i.workMode,
        duration: i.duration,
        stipendInfo: clampStr(i.stipendInfo, 200),
        deadline: i.deadline,
        applicationLink: safeUrl(i.applicationLink, 'https://internshala.com'),
        description: clampStr(i.description, 2000),
        isSampleEntry: i.isSampleEntry,
        postedAt: i.postedAt,
        visibility: 'portal',
        createdByUserId: uid,
        createdByRole: 'admin',
        createdByName: name,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    });

    SEED_SKILLS.slice(0, 16).forEach((s) => {
      batch.set(doc(db, 'skills', sanitizeId(s.id)), {
        name: s.name,
        category: s.category,
        description: clampStr(s.description, 800),
        keyTopics: clampList(s.keyTopics, 15),
        resourceIds: clampList(s.resourceIds, 15),
        visibility: 'portal',
        createdByUserId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    });

    SEED_LEARNING_RESOURCES.slice(0, 21).forEach((r) => {
      batch.set(doc(db, 'learning_resources', sanitizeId(r.id)), {
        title: r.title,
        provider: r.provider,
        url: safeUrl(r.url),
        category: r.category,
        format: r.format,
        description: clampStr(r.description, 800),
        visibility: 'portal',
        createdByUserId: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    });

    await batch.commit();
    return count;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'sample_catalog_batch');
  }
}
