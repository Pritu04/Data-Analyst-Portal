export type UserRole = 'student' | 'admin' | 'super_admin';

export function isStaffRole(role?: string | null): boolean {
  return role === 'admin' || role === 'super_admin';
}

export type InternshipStatus = 'Active' | 'Completed' | 'Suspended' | 'Pending';

export type AssignmentStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Submitted'
  | 'Under Review'
  | 'Evaluated'
  | 'Resubmission Required'
  | 'Overdue';

export type ProjectSubmissionStatus =
  | 'In Progress'
  | 'Submitted'
  | 'Under Review'
  | 'Evaluated'
  | 'Resubmission Required';

export interface UserProfile {
  id?: string;
  uid: string;
  fullName: string;
  username?: string;
  email: string;
  phoneNumber: string;
  collegeName: string;
  degree: string;
  graduationYear: number;
  role: UserRole;
  internshipStatus: InternshipStatus;
  programId: string;
  assignedFacultyUid?: string;
  assignedFacultyName?: string;
  hasRecoveryPin?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StaffProfileSummary {
  uid: string;
  fullName: string;
  email: string;
  role: 'admin' | 'super_admin';
  degree: string;
  internshipStatus: InternshipStatus;
}

export interface ManagedAccountSummary {
  uid: string;
  fullName: string;
  username?: string;
  email: string;
  role: UserRole;
  degree?: string;
  collegeName?: string;
  phoneNumber?: string;
  graduationYear?: number;
  assignedFacultyName?: string;
  internshipStatus: InternshipStatus;
  visiblePassword: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PasswordResetRequest {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: 'Requested' | 'Code Issued' | 'Completed' | 'Dismissed' | 'Pending';
  expiresAt?: string;
  resetCodeExpiresAt?: string;
  resolvedAt?: string;
  note?: string;
  requestedAt: string;
  updatedAt?: string;
}

export interface InternshipProgram {
  id: string;
  title: string;
  description: string;
  durationWeeks: number;
  organizationName: string;
  authorizedSignatory: string;
  isActive: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Enrollment {
  id: string;
  studentUid: string;
  programId: string;
  status: 'Active' | 'Completed' | 'Suspended';
  enrolledAt?: unknown;
  updatedAt?: unknown;
}

export interface SyllabusModule {
  id: string;
  programId: string;
  weekNumber: number;
  title: string;
  description: string;
  objectives: string[];
  practicalExercise: string;
  orderIndex: number;
  isPublished: boolean;
  facultyCompleted?: boolean;
  facultyCompletedAt?: string;
  assignedFacultyUid?: string;
  assignedFacultyName?: string;
  createdByUid?: string;
  updatedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Lesson {
  id: string;
  moduleId: string;
  weekNumber: number;
  title: string;
  summary: string;
  content: string;
  videoUrl: string;
  durationMinutes: number;
  orderIndex: number;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LessonResource {
  id: string;
  lessonId: string;
  moduleId: string;
  title: string;
  resourceType: 'PDF' | 'Video' | 'Dataset' | 'Guide';
  fileUrl: string;
  fileName: string;
  isPublished: boolean;
  createdAt?: unknown;
}

export interface LessonProgress {
  id: string;
  studentUid: string;
  lessonId: string;
  moduleId: string;
  completed: boolean;
  completedAt?: unknown;
  updatedAt?: unknown;
}

export interface Assignment {
  id: string;
  title: string;
  instructions: string;
  moduleId: string;
  weekNumber: number;
  assignmentScope?: 'module' | 'chapter';
  lessonId?: string;
  lessonTitle?: string;
  dueDate: string;
  maxMarks: number;
  tasks: string[];
  submissionsEnabled: boolean;
  assignedToAll: boolean;
  assignedStudentUids: string[];
  isPublished: boolean;
  createdByUid?: string;
  createdByName?: string;
  assignedFacultyUid?: string;
  assignedFacultyName?: string;
  updatedByUid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssignmentFile {
  id: string;
  assignmentId: string;
  title: string;
  fileName: string;
  fileType: string;
  fileUrl: string;
  fileSize: number;
  isPublished: boolean;
  createdAt?: unknown;
}

export interface AssignmentSubmissionEvent {
  id: string;
  status: AssignmentStatus;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  notes: string;
  timestamp: string;
  eventType: 'draft' | 'submitted' | 'evaluated' | 'resubmission_requested';
  marks?: number;
  maxMarks?: number;
  feedback?: string;
  actorUid?: string;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  studentUid: string;
  studentName: string;
  status: AssignmentStatus;
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  notes: string;
  submittedAt?: unknown;
  completedAt?: string;
  updatedAt?: unknown;
  submissionHistory?: AssignmentSubmissionEvent[];
}

export interface Evaluation {
  id: string;
  targetType: 'assignment' | 'project';
  targetId: string;
  submissionId: string;
  studentUid: string;
  marks: number;
  maxMarks: number;
  feedback: string;
  decision: 'Evaluated' | 'Resubmission Required';
  evaluatorUid: string;
  evaluatedAt?: unknown;
  updatedAt?: unknown;
}

export interface Project {
  id: string;
  title: string;
  description: string;
  tools: string[];
  deliverables: string[];
  datasetUrl: string;
  datasetName: string;
  dueDate: string;
  maxMarks: number;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ProjectSubmission {
  id: string;
  projectId: string;
  studentUid: string;
  studentName: string;
  status: ProjectSubmissionStatus;
  fileName: string;
  fileUrl: string;
  fileType: string;
  repoOrDashboardUrl: string;
  notes: string;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  weekNumber: number;
  moduleId: string;
  durationMinutes: number;
  passingPercentage: number;
  isPublished: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  quizId: string;
  questionType: 'mcq' | 'true_false';
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  points: number;
  orderIndex: number;
  isPublished: boolean;
  createdAt?: unknown;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  studentUid: string;
  studentName: string;
  answers: number[];
  score: number;
  totalPoints: number;
  percentage: number;
  passed: boolean;
  timeSpentSeconds: number;
  completedAt?: unknown;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  category: 'General' | 'Assignment' | 'Deadline' | 'Live Session' | 'Instructions';
  isPinned: boolean;
  isPublished: boolean;
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Certificate {
  id: string;
  certificateId: string;
  studentUid: string;
  studentName: string;
  internshipTitle: string;
  duration: string;
  completionDate: string;
  organizationName: string;
  authorizedSignatory: string;
  verificationUrl: string;
  status: 'Issued' | 'Revoked';
  issuedByUid: string;
  issuedAt?: unknown;
}

export interface LeaderboardEntry {
  id: string;
  studentUid: string;
  displayName: string;
  completedLessons: number;
  evaluatedAssignments: number;
  totalAssignmentMarks: number;
  avgAssignmentScore: number;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface LessonNote {
  id: string;
  studentUid: string;
  lessonId: string;
  moduleId: string;
  title: string;
  contentHtml: string;
  plainText: string;
  createdAt?: string;
  updatedAt: string;
}

