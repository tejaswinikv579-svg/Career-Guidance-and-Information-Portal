/**
 * Data model interfaces mirroring the 11 localStorage tables.
 * Keeping these strongly typed makes swapping localStorage for a
 * Flask + MySQL REST API straightforward later.
 */

export type UserRole = 'student' | 'teacher' | 'admin';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  yearOfStudy?: string;
  employeeId?: string;
  approvalStatus?: ApprovalStatus;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

/** Public user profile stored in React session state (never includes hash/salt). */
export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  department?: string;
  yearOfStudy?: string;
  employeeId?: string;
  approvalStatus?: ApprovalStatus;
  createdAt: string;
}

export type CareerCategory =
  | 'Software Development'
  | 'Web Development'
  | 'Data Science'
  | 'AI'
  | 'Cybersecurity'
  | 'Government Jobs'
  | 'Banking'
  | 'Business and Management'
  | 'Higher Education and Research';

export interface CareerRecord {
  id: string;
  title: string;
  category: CareerCategory;
  shortDescription: string;
  description: string;
  qualification: string;
  technicalSkills: string[];
  softSkills: string[];
  opportunities: string[];
  learningPath: string[];
  averageGrowthOutlook: string;
  featured: boolean;
  recommendedCourseIds: string[];
}

export interface CourseRecord {
  id: string;
  name: string;
  category: string;
  shortDescription: string;
  description: string;
  duration: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  eligibility: string;
  skillsCovered: string[];
  learningResourceIds: string[];
  learningResourceLink?: string;
  certificationInfo: string;
  provider: string;
  popular: boolean;
  createdByUserId?: string;
  createdByRole?: UserRole;
  createdByName?: string;
}

export type OpportunityType =
  | 'Internship'
  | 'Full-Time'
  | 'Part-Time'
  | 'Campus Placement'
  | 'Interview Link';

export interface JobRecord {
  id: string;
  title: string;
  company: string;
  qualifications: string;
  skills: string[];
  location: string;
  workMode: 'On-site' | 'Remote' | 'Hybrid';
  type: OpportunityType;
  deadline: string;
  applicationLink: string;
  description: string;
  isSampleEntry: boolean;
  postedAt: string;
  createdByUserId?: string;
  createdByRole?: UserRole;
  createdByName?: string;
}

export interface InternshipRecord {
  id: string;
  title: string;
  company: string;
  qualifications: string;
  skills: string[];
  location: string;
  workMode: 'On-site' | 'Remote' | 'Hybrid';
  duration: string;
  stipendInfo: string;
  deadline: string;
  applicationLink: string;
  description: string;
  isSampleEntry: boolean;
  postedAt: string;
  createdByUserId?: string;
  createdByRole?: UserRole;
  createdByName?: string;
}

export type SkillCategory = 'Technical' | 'Soft Skills' | 'Placement Preparation';

export interface SkillRecord {
  id: string;
  name: string;
  category: SkillCategory;
  description: string;
  keyTopics: string[];
  resourceIds: string[];
}

export interface LearningResourceRecord {
  id: string;
  title: string;
  provider: string;
  url: string;
  category: string;
  format: 'Documentation' | 'Course' | 'Interactive Guide' | 'Practice Platform' | 'Video Series';
  description: string;
}

export interface QuizQuestionRecord {
  id: string;
  order: number;
  prompt: string;
  theme: string;
}

export interface QuizOptionRecord {
  id: string;
  questionId: string;
  text: string;
  /** Maps careerId -> positive weight added when this option is selected. */
  careerWeights: Record<string, number>;
  /** Short plain-language reason surfaced in the result explanation. */
  reasonFragment: string;
}

export interface QuizRecommendation {
  careerId: string;
  careerTitle: string;
  category: CareerCategory;
  score: number;
  matchPercent: number;
  explanation: string;
  recommendedSkills: string[];
  recommendedCourseIds: string[];
}

export interface QuizResultRecord {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  takenAt: string;
  answers: Record<string, string>; // questionId -> optionId
  topCareers: QuizRecommendation[];
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
  status: 'New' | 'Reviewed';
}

export interface PortalDatabaseTables {
  users: UserRecord;
  careers: CareerRecord;
  courses: CourseRecord;
  jobs: JobRecord;
  internships: InternshipRecord;
  skills: SkillRecord;
  learning_resources: LearningResourceRecord;
  quiz_questions: QuizQuestionRecord;
  quiz_options: QuizOptionRecord;
  quiz_results: QuizResultRecord;
  contact_messages: ContactMessageRecord;
}

export type TableName = keyof PortalDatabaseTables;

export interface DashboardStats {
  careers: number;
  courses: number;
  jobs: number;
  internships: number;
  students: number;
  teachers: number;
  pendingTeachers: number;
  quizAttempts: number;
  learningResources: number;
  contactMessages: number;
}
