/**
 * Single Data-Service Layer wrapping localStorage as relational-style tables.
 *
 * Tables stored in localStorage:
 *   - users (roles: student, teacher, admin)
 *   - careers
 *   - courses
 *   - jobs (includes Internship, Full-Time, Part-Time, Campus Placement, Interview Link)
 *   - internships
 *   - skills
 *   - learning_resources
 *   - quiz_questions
 *   - quiz_options
 *   - quiz_results
 *   - contact_messages
 *
 * Role-based and ownership permissions are enforced here as well as in the UI
 * routes, mirroring what a future Flask + MySQL backend API would enforce.
 */

import type {
  TableName,
  PortalDatabaseTables,
  UserRecord,
  UserRole,
  ApprovalStatus,
  SessionUser,
  CareerRecord,
  CourseRecord,
  JobRecord,
  InternshipRecord,
  SkillRecord,
  LearningResourceRecord,
  QuizQuestionRecord,
  QuizOptionRecord,
  QuizResultRecord,
  ContactMessageRecord,
  DashboardStats,
} from '../types/models';
import {
  SEED_CAREERS,
  SEED_COURSES,
  SEED_JOBS,
  SEED_INTERNSHIPS,
  SEED_SKILLS,
  SEED_LEARNING_RESOURCES,
  SEED_QUIZ_QUESTIONS,
  SEED_QUIZ_OPTIONS,
  SEED_QUIZ_RESULTS,
  SEED_CONTACT_MESSAGES,
} from '../data/seedData';
import { generateSalt, hashPassword, verifyPassword } from '../utils/crypto';

const TABLE_PREFIX = 'cgp_table_';
const SESSION_KEY = 'cgp_session_user';
const SEED_VERSION_KEY = 'cgp_seed_version';
const CURRENT_SEED_VERSION = '1.1.0';

function getTableKey(table: TableName): string {
  return `${TABLE_PREFIX}${table}`;
}

function readTable<T extends TableName>(table: T): PortalDatabaseTables[T][] {
  try {
    const raw = localStorage.getItem(getTableKey(table));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PortalDatabaseTables[T][]) : [];
  } catch (err) {
    console.error(`Failed reading table "${table}":`, err);
    return [];
  }
}

function writeTable<T extends TableName>(table: T, rows: PortalDatabaseTables[T][]): void {
  try {
    localStorage.setItem(getTableKey(table), JSON.stringify(rows));
  } catch (err) {
    console.error(`Failed writing table "${table}":`, err);
    throw new Error('Browser storage is full or unavailable. Please clear site data and retry.');
  }
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function toSessionUser(user: UserRecord): SessionUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    department: user.department,
    yearOfStudy: user.yearOfStudy,
    employeeId: user.employeeId,
    approvalStatus: user.approvalStatus ?? 'approved',
    createdAt: user.createdAt,
  };
}

const FIREBASE_SESSION_FLAG = 'cgp_session_provider';

function getCurrentSessionInternal(): SessionUser | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SessionUser;
    if (!parsed || !parsed.id || !parsed.role) return null;
    if (localStorage.getItem(FIREBASE_SESSION_FLAG) === 'firebase') {
      return parsed;
    }
    // Re-verify account still exists & approved status for local accounts
    const dbUser = readTable('users').find((u) => u.id === parsed.id);
    if (!dbUser) {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    if (dbUser.role === 'teacher' && (dbUser.approvalStatus ?? 'approved') !== 'approved') {
      localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return toSessionUser(dbUser);
  } catch {
    return null;
  }
}

function requireRole(allowed: UserRole[]): SessionUser {
  const session = getCurrentSessionInternal();
  if (!session) {
    throw new Error('Please sign in to perform this action.');
  }
  if (!allowed.includes(session.role)) {
    throw new Error('You do not have permission to perform this action.');
  }
  return session;
}

function requireOwnerOrAdmin(createdByUserId?: string): SessionUser {
  const session = requireRole(['teacher', 'admin']);
  if (session.role === 'admin') return session;
  if (!createdByUserId || createdByUserId !== session.id) {
    throw new Error('You can only edit or delete entries that you created.');
  }
  return session;
}

let seedPromise: Promise<void> | null = null;

/**
 * Ensures all 11 localStorage tables exist and demo accounts (student, teacher, admin)
 * have freshly salted SHA-256 hashes without wiping existing user-created data.
 */
export function initializeDatabase(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    const storedVersion = localStorage.getItem(SEED_VERSION_KEY);
    const existingUsers = readTable('users');

    if (storedVersion !== CURRENT_SEED_VERSION || existingUsers.length === 0) {
      const updatedUsers = [...existingUsers];

      // Ensure demo admin exists
      if (!updatedUsers.some((u) => u.email.toLowerCase() === 'admin@portal.com')) {
        const adminSalt = generateSalt();
        const adminHash = await hashPassword('Admin@123', adminSalt);
        updatedUsers.push({
          id: 'user-admin-1',
          name: 'Portal Administrator',
          email: 'admin@portal.com',
          role: 'admin',
          department: 'Training & Placement Cell',
          employeeId: 'ADM-001',
          approvalStatus: 'approved',
          passwordSalt: adminSalt,
          passwordHash: adminHash,
          createdAt: '2026-11-01T09:00:00.000Z',
        });
      }

      // Ensure demo approved teacher exists
      if (!updatedUsers.some((u) => u.email.toLowerCase() === 'teacher@portal.com')) {
        const teacherSalt = generateSalt();
        const teacherHash = await hashPassword('Teacher@123', teacherSalt);
        updatedUsers.push({
          id: 'user-teacher-1',
          name: 'Prof. Arjun Mehta',
          email: 'teacher@portal.com',
          role: 'teacher',
          department: 'Placement & Career Department',
          employeeId: 'FAC-104',
          approvalStatus: 'approved',
          passwordSalt: teacherSalt,
          passwordHash: teacherHash,
          createdAt: '2026-11-10T10:00:00.000Z',
        });
      }

      // Ensure demo student exists
      if (!updatedUsers.some((u) => u.email.toLowerCase() === 'student@portal.com')) {
        const studentSalt = generateSalt();
        const studentHash = await hashPassword('Student@123', studentSalt);
        updatedUsers.push({
          id: 'user-student-1',
          name: 'Riya Sharma',
          email: 'student@portal.com',
          role: 'student',
          department: 'Computer Science & Engineering',
          yearOfStudy: '3rd Year',
          approvalStatus: 'approved',
          passwordSalt: studentSalt,
          passwordHash: studentHash,
          createdAt: '2026-11-15T11:30:00.000Z',
        });
      }

      // Backfill approvalStatus on any legacy accounts
      const normalizedUsers = updatedUsers.map((u) => ({
        ...u,
        approvalStatus: u.approvalStatus ?? 'approved',
      }));
      writeTable('users', normalizedUsers);

      if (!localStorage.getItem(getTableKey('learning_resources'))) {
        writeTable('learning_resources', SEED_LEARNING_RESOURCES);
      }
      if (!localStorage.getItem(getTableKey('careers'))) {
        writeTable('careers', SEED_CAREERS);
      }
      if (!localStorage.getItem(getTableKey('courses'))) {
        writeTable('courses', SEED_COURSES);
      }
      if (!localStorage.getItem(getTableKey('jobs'))) {
        writeTable('jobs', SEED_JOBS);
      }
      if (!localStorage.getItem(getTableKey('internships'))) {
        writeTable('internships', SEED_INTERNSHIPS);
      }
      if (!localStorage.getItem(getTableKey('skills'))) {
        writeTable('skills', SEED_SKILLS);
      }
      if (!localStorage.getItem(getTableKey('quiz_questions'))) {
        writeTable('quiz_questions', SEED_QUIZ_QUESTIONS);
      }
      if (!localStorage.getItem(getTableKey('quiz_options'))) {
        writeTable('quiz_options', SEED_QUIZ_OPTIONS);
      }
      if (!localStorage.getItem(getTableKey('quiz_results'))) {
        writeTable('quiz_results', SEED_QUIZ_RESULTS);
      }
      if (!localStorage.getItem(getTableKey('contact_messages'))) {
        writeTable('contact_messages', SEED_CONTACT_MESSAGES);
      }

      localStorage.setItem(SEED_VERSION_KEY, CURRENT_SEED_VERSION);
    }
  })().catch((err) => {
    seedPromise = null;
    throw err;
  });

  return seedPromise;
}

export const dataService = {
  // ---------------- Session / Auth ----------------
  getSession(): SessionUser | null {
    return getCurrentSessionInternal();
  },

  clearSession(): void {
    localStorage.removeItem(FIREBASE_SESSION_FLAG);
    localStorage.removeItem(SESSION_KEY);
  },

  setFirebaseSession(sessionUser: SessionUser): void {
    localStorage.setItem(FIREBASE_SESSION_FLAG, 'firebase');
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
  },

  applyCloudSnapshot(snapshot: {
    careers?: CareerRecord[];
    courses?: CourseRecord[];
    jobs?: JobRecord[];
    internships?: InternshipRecord[];
    skills?: SkillRecord[];
    learning_resources?: LearningResourceRecord[];
    quiz_results?: QuizResultRecord[];
    contact_messages?: ContactMessageRecord[];
    users?: SessionUser[];
  }): void {
    if (snapshot.careers && snapshot.careers.length > 0) {
      writeTable('careers', snapshot.careers);
    }
    if (snapshot.courses && snapshot.courses.length > 0) {
      writeTable('courses', snapshot.courses);
    }
    if (snapshot.jobs && snapshot.jobs.length > 0) {
      writeTable('jobs', snapshot.jobs);
    }
    if (snapshot.internships && snapshot.internships.length > 0) {
      writeTable('internships', snapshot.internships);
    }
    if (snapshot.skills && snapshot.skills.length > 0) {
      writeTable('skills', snapshot.skills);
    }
    if (snapshot.learning_resources && snapshot.learning_resources.length > 0) {
      writeTable('learning_resources', snapshot.learning_resources);
    }
    if (snapshot.quiz_results && snapshot.quiz_results.length > 0) {
      const merged = new Map<string, QuizResultRecord>();
      readTable('quiz_results').forEach((item) => merged.set(item.id, item));
      snapshot.quiz_results.forEach((item) => merged.set(item.id, item));
      writeTable('quiz_results', Array.from(merged.values()));
    }
    if (snapshot.contact_messages && snapshot.contact_messages.length > 0) {
      const merged = new Map<string, ContactMessageRecord>();
      readTable('contact_messages').forEach((item) => merged.set(item.id, item));
      snapshot.contact_messages.forEach((item) => merged.set(item.id, item));
      writeTable('contact_messages', Array.from(merged.values()));
    }
    if (snapshot.users && snapshot.users.length > 0) {
      const existingUsers = readTable('users');
      const byId = new Map<string, UserRecord>();
      existingUsers.forEach((u) => byId.set(u.id, u));
      snapshot.users.forEach((cu) => {
        const prev = byId.get(cu.id);
        byId.set(cu.id, {
          id: cu.id,
          name: cu.name,
          email: cu.email,
          role: cu.role,
          department: cu.department,
          yearOfStudy: cu.yearOfStudy,
          employeeId: cu.employeeId,
          approvalStatus: cu.approvalStatus ?? 'approved',
          createdAt: cu.createdAt || prev?.createdAt || new Date().toISOString(),
          passwordSalt: prev?.passwordSalt ?? 'cloud-auth',
          passwordHash: prev?.passwordHash ?? 'cloud-auth',
        });
      });
      writeTable('users', Array.from(byId.values()));
    }
  },

  async registerStudent(input: {
    name: string;
    email: string;
    password: string;
    department: string;
    yearOfStudy: string;
  }): Promise<{ user?: SessionUser; error?: string }> {
    await initializeDatabase();
    const normalizedEmail = input.email.trim().toLowerCase();
    const users = readTable('users');

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { error: 'An account with this email address already exists.' };
    }

    const salt = generateSalt();
    const hash = await hashPassword(input.password, salt);

    const newUser: UserRecord = {
      id: createId('user'),
      name: input.name.trim(),
      email: normalizedEmail,
      role: 'student',
      department: input.department.trim(),
      yearOfStudy: input.yearOfStudy,
      approvalStatus: 'approved',
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };

    writeTable('users', [newUser, ...users]);
    const sessionUser = toSessionUser(newUser);
    localStorage.removeItem(FIREBASE_SESSION_FLAG);
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return { user: sessionUser };
  },

  /**
   * Register a new Teacher / Placement Department account.
   * Starts in "pending" status and must be approved by an Admin before signing in.
   */
  async registerTeacher(input: {
    name: string;
    email: string;
    password: string;
    department: string;
    employeeId: string;
  }): Promise<{ pendingUser?: SessionUser; error?: string }> {
    await initializeDatabase();
    const normalizedEmail = input.email.trim().toLowerCase();
    const users = readTable('users');

    if (users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      return { error: 'An account with this email address already exists.' };
    }

    const salt = generateSalt();
    const hash = await hashPassword(input.password, salt);

    const newTeacher: UserRecord = {
      id: createId('teacher'),
      name: input.name.trim(),
      email: normalizedEmail,
      role: 'teacher',
      department: input.department.trim(),
      employeeId: input.employeeId.trim(),
      approvalStatus: 'pending',
      passwordSalt: salt,
      passwordHash: hash,
      createdAt: new Date().toISOString(),
    };

    writeTable('users', [newTeacher, ...users]);
    return { pendingUser: toSessionUser(newTeacher) };
  },

  async login(
    email: string,
    password: string,
    expectedRole: UserRole
  ): Promise<{ user?: SessionUser; error?: string }> {
    await initializeDatabase();
    const normalizedEmail = email.trim().toLowerCase();
    const users = readTable('users');
    const found = users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!found) {
      return { error: 'Account not found. Please check your email or register.' };
    }

    const valid = await verifyPassword(password, found.passwordSalt, found.passwordHash);
    if (!valid) {
      return { error: 'Incorrect password. Please try again.' };
    }

    if (found.role !== expectedRole) {
      const roleLabels: Record<UserRole, string> = {
        student: 'Student',
        teacher: 'Teacher / Placement',
        admin: 'Admin',
      };
      return {
        error: `This account is registered as ${roleLabels[found.role]}. Please select the ${roleLabels[found.role]} role to sign in.`,
      };
    }

    if (found.role === 'teacher') {
      const status = found.approvalStatus ?? 'approved';
      if (status === 'pending') {
        return { error: 'Your account is awaiting admin approval' };
      }
      if (status === 'rejected') {
        return { error: 'Your teacher account was rejected by the administrator. Please contact support.' };
      }
    }

    const sessionUser = toSessionUser(found);
    localStorage.removeItem(FIREBASE_SESSION_FLAG);
    localStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return { user: sessionUser };
  },

  logout(): void {
    localStorage.removeItem(FIREBASE_SESSION_FLAG);
    localStorage.removeItem(SESSION_KEY);
  },

  // ---------------- Users Management (Admin only) ----------------
  getAllUsers(): SessionUser[] {
    requireRole(['admin']);
    return readTable('users').map(toSessionUser);
  },

  getStudents(): SessionUser[] {
    requireRole(['admin']);
    return readTable('users')
      .filter((u) => u.role === 'student')
      .map(toSessionUser);
  },

  getTeachers(): SessionUser[] {
    requireRole(['admin']);
    return readTable('users')
      .filter((u) => u.role === 'teacher')
      .map(toSessionUser);
  },

  updateTeacherApprovalStatus(userId: string, status: ApprovalStatus): SessionUser {
    requireRole(['admin']);
    const users = readTable('users');
    const idx = users.findIndex((u) => u.id === userId && u.role === 'teacher');
    if (idx === -1) {
      throw new Error('Teacher account not found.');
    }
    users[idx] = { ...users[idx], approvalStatus: status };
    writeTable('users', users);
    return toSessionUser(users[idx]);
  },

  deleteUser(userId: string): boolean {
    const admin = requireRole(['admin']);
    if (userId === admin.id) {
      throw new Error('You cannot delete your own active administrator account.');
    }
    const users = readTable('users');
    const filtered = users.filter((u) => u.id !== userId);
    if (filtered.length === users.length) return false;
    writeTable('users', filtered);
    return true;
  },

  // ---------------- Careers CRUD (Admin only for writes) ----------------
  getCareers(): CareerRecord[] {
    return readTable('careers');
  },
  getCareerById(id: string): CareerRecord | undefined {
    return readTable('careers').find((c) => c.id === id);
  },
  createCareer(payload: Omit<CareerRecord, 'id'>): CareerRecord {
    requireRole(['admin']);
    const items = readTable('careers');
    const record: CareerRecord = { ...payload, id: createId('career') };
    writeTable('careers', [record, ...items]);
    return record;
  },
  updateCareer(id: string, payload: Omit<CareerRecord, 'id'>): CareerRecord | undefined {
    requireRole(['admin']);
    const items = readTable('careers');
    const idx = items.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    const updated: CareerRecord = { ...payload, id };
    items[idx] = updated;
    writeTable('careers', items);
    return updated;
  },
  deleteCareer(id: string): boolean {
    requireRole(['admin']);
    const items = readTable('careers');
    const filtered = items.filter((c) => c.id !== id);
    if (filtered.length === items.length) return false;
    writeTable('careers', filtered);
    return true;
  },

  // ---------------- Courses CRUD (Teacher owns own, Admin manages all) ----------------
  getCourses(): CourseRecord[] {
    return readTable('courses');
  },
  getCourseById(id: string): CourseRecord | undefined {
    return readTable('courses').find((c) => c.id === id);
  },
  createCourse(payload: Omit<CourseRecord, 'id'>): CourseRecord {
    const actor = requireRole(['teacher', 'admin']);
    const items = readTable('courses');
    const record: CourseRecord = {
      ...payload,
      id: createId('course'),
      createdByUserId: actor.id,
      createdByRole: actor.role,
      createdByName: actor.name,
    };
    writeTable('courses', [record, ...items]);
    return record;
  },
  updateCourse(id: string, payload: Omit<CourseRecord, 'id'>): CourseRecord | undefined {
    const items = readTable('courses');
    const idx = items.findIndex((c) => c.id === id);
    if (idx === -1) return undefined;
    const existing = items[idx];
    requireOwnerOrAdmin(existing.createdByUserId);
    const updated: CourseRecord = {
      ...payload,
      id,
      createdByUserId: existing.createdByUserId,
      createdByRole: existing.createdByRole,
      createdByName: existing.createdByName,
    };
    items[idx] = updated;
    writeTable('courses', items);
    return updated;
  },
  deleteCourse(id: string): boolean {
    const items = readTable('courses');
    const existing = items.find((c) => c.id === id);
    if (!existing) return false;
    requireOwnerOrAdmin(existing.createdByUserId);
    const filtered = items.filter((c) => c.id !== id);
    writeTable('courses', filtered);
    return true;
  },

  // ---------------- Jobs / Interview Links CRUD (Teacher owns own, Admin manages all) ----------------
  getJobs(): JobRecord[] {
    return readTable('jobs');
  },
  createJob(payload: Omit<JobRecord, 'id'>): JobRecord {
    const actor = requireRole(['teacher', 'admin']);
    const items = readTable('jobs');
    const record: JobRecord = {
      ...payload,
      id: createId('job'),
      createdByUserId: actor.id,
      createdByRole: actor.role,
      createdByName: actor.name,
    };
    writeTable('jobs', [record, ...items]);
    return record;
  },
  updateJob(id: string, payload: Omit<JobRecord, 'id'>): JobRecord | undefined {
    const items = readTable('jobs');
    const idx = items.findIndex((j) => j.id === id);
    if (idx === -1) return undefined;
    const existing = items[idx];
    requireOwnerOrAdmin(existing.createdByUserId);
    const updated: JobRecord = {
      ...payload,
      id,
      createdByUserId: existing.createdByUserId,
      createdByRole: existing.createdByRole,
      createdByName: existing.createdByName,
    };
    items[idx] = updated;
    writeTable('jobs', items);
    return updated;
  },
  deleteJob(id: string): boolean {
    const items = readTable('jobs');
    const existing = items.find((j) => j.id === id);
    if (!existing) return false;
    requireOwnerOrAdmin(existing.createdByUserId);
    const filtered = items.filter((j) => j.id !== id);
    writeTable('jobs', filtered);
    return true;
  },

  // ---------------- Internships CRUD (Teacher owns own, Admin manages all) ----------------
  getInternships(): InternshipRecord[] {
    return readTable('internships');
  },
  createInternship(payload: Omit<InternshipRecord, 'id'>): InternshipRecord {
    const actor = requireRole(['teacher', 'admin']);
    const items = readTable('internships');
    const record: InternshipRecord = {
      ...payload,
      id: createId('int'),
      createdByUserId: actor.id,
      createdByRole: actor.role,
      createdByName: actor.name,
    };
    writeTable('internships', [record, ...items]);
    return record;
  },
  updateInternship(id: string, payload: Omit<InternshipRecord, 'id'>): InternshipRecord | undefined {
    const items = readTable('internships');
    const idx = items.findIndex((i) => i.id === id);
    if (idx === -1) return undefined;
    const existing = items[idx];
    requireOwnerOrAdmin(existing.createdByUserId);
    const updated: InternshipRecord = {
      ...payload,
      id,
      createdByUserId: existing.createdByUserId,
      createdByRole: existing.createdByRole,
      createdByName: existing.createdByName,
    };
    items[idx] = updated;
    writeTable('internships', items);
    return updated;
  },
  deleteInternship(id: string): boolean {
    const items = readTable('internships');
    const existing = items.find((i) => i.id === id);
    if (!existing) return false;
    requireOwnerOrAdmin(existing.createdByUserId);
    const filtered = items.filter((i) => i.id !== id);
    writeTable('internships', filtered);
    return true;
  },

  // ---------------- Skills ----------------
  getSkills(): SkillRecord[] {
    return readTable('skills');
  },

  // ---------------- Learning Resources CRUD (Admin only for writes) ----------------
  getLearningResources(): LearningResourceRecord[] {
    return readTable('learning_resources');
  },
  createLearningResource(payload: Omit<LearningResourceRecord, 'id'>): LearningResourceRecord {
    requireRole(['admin']);
    const items = readTable('learning_resources');
    const record: LearningResourceRecord = { ...payload, id: createId('res') };
    writeTable('learning_resources', [record, ...items]);
    return record;
  },
  updateLearningResource(
    id: string,
    payload: Omit<LearningResourceRecord, 'id'>
  ): LearningResourceRecord | undefined {
    requireRole(['admin']);
    const items = readTable('learning_resources');
    const idx = items.findIndex((r) => r.id === id);
    if (idx === -1) return undefined;
    const updated: LearningResourceRecord = { ...payload, id };
    items[idx] = updated;
    writeTable('learning_resources', items);
    return updated;
  },
  deleteLearningResource(id: string): boolean {
    requireRole(['admin']);
    const items = readTable('learning_resources');
    const filtered = items.filter((r) => r.id !== id);
    if (filtered.length === items.length) return false;
    writeTable('learning_resources', filtered);
    return true;
  },

  // ---------------- Quiz Tables (Students only for saving) ----------------
  getQuizQuestions(): QuizQuestionRecord[] {
    return [...readTable('quiz_questions')].sort((a, b) => a.order - b.order);
  },
  getQuizOptions(): QuizOptionRecord[] {
    return readTable('quiz_options');
  },
  getQuizResults(): QuizResultRecord[] {
    requireRole(['admin']);
    return readTable('quiz_results');
  },
  getQuizResultsByUser(userId: string): QuizResultRecord[] {
    const actor = requireRole(['student', 'admin']);
    if (actor.role === 'student' && actor.id !== userId) {
      throw new Error('You can only view your own quiz results.');
    }
    return readTable('quiz_results')
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.takenAt.localeCompare(a.takenAt));
  },
  saveQuizResult(payload: Omit<QuizResultRecord, 'id'>): QuizResultRecord {
    const actor = requireRole(['student']);
    const items = readTable('quiz_results');
    const record: QuizResultRecord = {
      ...payload,
      id: createId('quiz'),
      userId: actor.id,
      userName: actor.name,
      userEmail: actor.email,
    };
    writeTable('quiz_results', [record, ...items]);
    return record;
  },

  // ---------------- Contact Messages CRUD ----------------
  getContactMessages(): ContactMessageRecord[] {
    requireRole(['admin']);
    return [...readTable('contact_messages')].sort((a, b) =>
      String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? ''))
    );
  },
  createContactMessage(
    payload: Pick<ContactMessageRecord, 'name' | 'email' | 'subject' | 'message'>
  ): ContactMessageRecord {
    requireRole(['student', 'teacher', 'admin']);
    const items = readTable('contact_messages');
    const record: ContactMessageRecord = {
      ...payload,
      id: createId('msg'),
      createdAt: new Date().toISOString(),
      status: 'New',
    };
    writeTable('contact_messages', [record, ...items]);
    return record;
  },
  updateContactMessageStatus(id: string, status: 'New' | 'Reviewed'): boolean {
    requireRole(['admin']);
    const items = readTable('contact_messages');
    const idx = items.findIndex((m) => m.id === id);
    if (idx === -1) return false;
    items[idx] = { ...items[idx], status };
    writeTable('contact_messages', items);
    return true;
  },
  deleteContactMessage(id: string): boolean {
    requireRole(['admin']);
    const items = readTable('contact_messages');
    const filtered = items.filter((m) => m.id !== id);
    if (filtered.length === items.length) return false;
    writeTable('contact_messages', filtered);
    return true;
  },

  // ---------------- Dashboard Stats ----------------
  getDashboardStats(): DashboardStats {
    const users = readTable('users');
    const teachers = users.filter((u) => u.role === 'teacher');
    return {
      careers: readTable('careers').length,
      courses: readTable('courses').length,
      jobs: readTable('jobs').length,
      internships: readTable('internships').length,
      students: users.filter((u) => u.role === 'student').length,
      teachers: teachers.length,
      pendingTeachers: teachers.filter((u) => (u.approvalStatus ?? 'approved') === 'pending').length,
      quizAttempts: readTable('quiz_results').length,
      learningResources: readTable('learning_resources').length,
      contactMessages: readTable('contact_messages').length,
    };
  },
};
