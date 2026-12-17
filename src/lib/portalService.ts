import { apiFetch } from './authSession';
import {
  Announcement,
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Certificate,
  Evaluation,
  InternshipProgram,
  LeaderboardEntry,
  Lesson,
  LessonNote,
  LessonProgress,
  LessonResource,
  ManagedAccountSummary,
  PasswordResetRequest,
  Project,
  ProjectSubmission,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  StaffProfileSummary,
  SyllabusModule,
  UserProfile,
} from '../types/portal';

export interface PortalBootstrapPayload {
  programs: InternshipProgram[];
  modules: SyllabusModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  lessonProgress: LessonProgress[];
  lessonNotes: LessonNote[];
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  assignmentSubmissions: AssignmentSubmission[];
  evaluations: Evaluation[];
  projects: Project[];
  projectSubmissions: ProjectSubmission[];
  quizzes: Quiz[];
  quizQuestions: QuizQuestion[];
  quizAttempts: QuizAttempt[];
  announcements: Announcement[];
  certificates: Certificate[];
  students: UserProfile[];
  staffProfiles?: StaffProfileSummary[];
  leaderboard: LeaderboardEntry[];
}

export function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

export function computeLeaderboardScore(
  entry: Pick<LeaderboardEntry, 'completedLessons' | 'totalAssignmentMarks'>
): number {
  return Math.round(entry.completedLessons * 10 + entry.totalAssignmentMarks);
}

export async function fetchPortalBootstrap(): Promise<PortalBootstrapPayload> {
  return apiFetch<PortalBootstrapPayload>('/api/portal/bootstrap');
}

// --- Profiles ---

export async function getUserProfile(): Promise<UserProfile | null> {
  const res = await apiFetch<{ profile: UserProfile }>('/api/auth/me');
  return res.profile;
}

export async function updateStudentProfileDetails(
  _uid: string,
  updates: {
    fullName?: string;
    phoneNumber?: string;
    collegeName?: string;
    degree?: string;
    graduationYear?: number;
    recoveryPin?: string;
    clearRecoveryPin?: boolean;
  }
): Promise<UserProfile> {
  const res = await apiFetch<{ profile: UserProfile }>('/api/profile', {
    method: 'PUT',
    body: JSON.stringify(updates),
  });
  return res.profile;
}

export async function adminUpdateStudentStatus(
  studentUid: string,
  internshipStatus: UserProfile['internshipStatus']
): Promise<void> {
  await apiFetch(`/api/admin/students/${encodeURIComponent(studentUid)}/status`, {
    method: 'PUT',
    body: JSON.stringify({ internshipStatus }),
  });
}

// --- Programs ---

export async function saveProgram(
  program: Omit<InternshipProgram, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<void> {
  await apiFetch('/api/admin/programs', {
    method: 'POST',
    body: JSON.stringify({ ...program, id: existingId }),
  });
}

// --- Syllabus: Modules, Lessons, Resources, Progress ---

export async function saveModule(
  mod: Omit<SyllabusModule, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/modules', {
    method: 'POST',
    body: JSON.stringify({ ...mod, id: existingId }),
  });
  return res.id;
}

export async function deleteModule(moduleId: string): Promise<void> {
  await apiFetch(`/api/admin/modules/${encodeURIComponent(moduleId)}`, {
    method: 'DELETE',
  });
}

export async function saveLesson(
  les: Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/lessons', {
    method: 'POST',
    body: JSON.stringify({ ...les, id: existingId }),
  });
  return res.id;
}

export async function deleteLesson(lessonId: string): Promise<void> {
  await apiFetch(`/api/admin/lessons/${encodeURIComponent(lessonId)}`, {
    method: 'DELETE',
  });
}

export async function createLessonResource(
  resPayload: Omit<LessonResource, 'id' | 'createdAt'>
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/lesson-resources', {
    method: 'POST',
    body: JSON.stringify(resPayload),
  });
  return res.id;
}

export async function deleteLessonResource(resourceId: string): Promise<void> {
  await apiFetch(`/api/admin/lesson-resources/${encodeURIComponent(resourceId)}`, {
    method: 'DELETE',
  });
}

export async function toggleLessonCompletion(
  _studentUid: string,
  lessonId: string,
  moduleId: string,
  completed: boolean
): Promise<void> {
  await apiFetch('/api/lesson-progress/toggle', {
    method: 'POST',
    body: JSON.stringify({ lessonId, moduleId, completed }),
  });
}

export async function saveLessonNote(params: {
  lessonId: string;
  moduleId: string;
  title?: string;
  contentHtml: string;
}): Promise<{ lessonNote: LessonNote | null; deleted: boolean }> {
  return apiFetch<{ lessonNote: LessonNote | null; deleted: boolean }>('/api/lesson-notes', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function deleteLessonNote(lessonId: string): Promise<void> {
  await apiFetch(`/api/lesson-notes/${encodeURIComponent(lessonId)}`, {
    method: 'DELETE',
  });
}

// --- Assignments & Submissions & Evaluations ---

export async function saveAssignment(
  asgn: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/assignments', {
    method: 'POST',
    body: JSON.stringify({ ...asgn, id: existingId }),
  });
  return res.id;
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  await apiFetch(`/api/admin/assignments/${encodeURIComponent(assignmentId)}`, {
    method: 'DELETE',
  });
}

export async function createAssignmentFile(
  file: Omit<AssignmentFile, 'id' | 'createdAt'>
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/assignment-files', {
    method: 'POST',
    body: JSON.stringify(file),
  });
  return res.id;
}

export async function submitAssignmentWork(params: {
  assignmentId: string;
  studentUid: string;
  studentName: string;
  status: 'In Progress' | 'Submitted';
  fileName: string;
  fileUrl: string;
  fileType: string;
  fileSize: number;
  notes: string;
}): Promise<string> {
  const res = await apiFetch<{ submission: AssignmentSubmission }>(
    `/api/assignments/${encodeURIComponent(params.assignmentId)}/submit`,
    {
      method: 'POST',
      body: JSON.stringify({
        status: params.status,
        fileName: params.fileName,
        fileUrl: params.fileUrl,
        fileType: params.fileType,
        fileSize: params.fileSize,
        notes: params.notes,
      }),
    }
  );
  return res.submission.id;
}

export async function adminEvaluateSubmission(params: {
  targetType: 'assignment' | 'project';
  targetId: string;
  submissionId: string;
  studentUid: string;
  marks: number;
  maxMarks: number;
  feedback: string;
  decision: 'Evaluated' | 'Resubmission Required';
  evaluatorUid: string;
}): Promise<void> {
  await apiFetch('/api/admin/evaluations', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

// --- Projects & Submissions ---

export async function saveProject(
  proj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/projects', {
    method: 'POST',
    body: JSON.stringify({ ...proj, id: existingId }),
  });
  return res.id;
}

export async function deleteProject(projectId: string): Promise<void> {
  await apiFetch(`/api/admin/projects/${encodeURIComponent(projectId)}`, {
    method: 'DELETE',
  });
}

export async function submitProjectWork(params: {
  projectId: string;
  studentUid: string;
  studentName: string;
  fileName: string;
  fileUrl: string;
  fileType: string;
  repoOrDashboardUrl: string;
  notes: string;
}): Promise<string> {
  const res = await apiFetch<{ submission: ProjectSubmission }>(
    `/api/projects/${encodeURIComponent(params.projectId)}/submit`,
    {
      method: 'POST',
      body: JSON.stringify({
        fileName: params.fileName,
        fileUrl: params.fileUrl,
        fileType: params.fileType,
        repoOrDashboardUrl: params.repoOrDashboardUrl,
        notes: params.notes,
      }),
    }
  );
  return res.submission.id;
}

// --- Quizzes, Questions, Attempts ---

export async function saveQuiz(
  quiz: Omit<Quiz, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/quizzes', {
    method: 'POST',
    body: JSON.stringify({ ...quiz, id: existingId }),
  });
  return res.id;
}

export async function deleteQuiz(quizId: string): Promise<void> {
  await apiFetch(`/api/admin/quizzes/${encodeURIComponent(quizId)}`, {
    method: 'DELETE',
  });
}

export async function saveQuizQuestion(
  qq: Omit<QuizQuestion, 'id' | 'createdAt'>,
  existingId?: string
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/quiz-questions', {
    method: 'POST',
    body: JSON.stringify({ ...qq, id: existingId }),
  });
  return res.id;
}

export async function deleteQuizQuestion(questionId: string): Promise<void> {
  await apiFetch(`/api/admin/quiz-questions/${encodeURIComponent(questionId)}`, {
    method: 'DELETE',
  });
}

export async function submitQuizAttempt(params: {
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
}): Promise<string> {
  const res = await apiFetch<{ attempt: QuizAttempt }>(
    `/api/quizzes/${encodeURIComponent(params.quizId)}/attempt`,
    {
      method: 'POST',
      body: JSON.stringify({
        answers: params.answers,
        timeSpentSeconds: params.timeSpentSeconds,
      }),
    }
  );
  return res.attempt.id;
}

// --- Announcements ---

export async function saveAnnouncement(
  ann: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const res = await apiFetch<{ id: string }>('/api/admin/announcements', {
    method: 'POST',
    body: JSON.stringify({ ...ann, id: existingId }),
  });
  return res.id;
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  await apiFetch(`/api/admin/announcements/${encodeURIComponent(announcementId)}`, {
    method: 'DELETE',
  });
}

// --- Certificates ---

export async function verifyCertificateById(certificateId: string): Promise<Certificate | null> {
  const cleanId = certificateId.trim();
  if (!cleanId || !/^[a-zA-Z0-9_\-]+$/.test(cleanId)) return null;
  const response = await fetch(`/api/certificates/verify/${encodeURIComponent(cleanId)}`, {
    credentials: 'same-origin',
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error('Unable to verify certificate at this time.');
  }
  const data = (await response.json()) as { certificate: Certificate | null };
  return data.certificate || null;
}

export async function issueCertificate(params: {
  certificateId: string;
  studentUid: string;
  studentName: string;
  internshipTitle: string;
  duration: string;
  completionDate: string;
  organizationName: string;
  authorizedSignatory: string;
  verificationUrl: string;
  issuedByUid: string;
}): Promise<void> {
  await apiFetch('/api/admin/certificates/issue', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function updateCertificateStatus(
  certificateId: string,
  status: 'Issued' | 'Revoked'
): Promise<void> {
  await apiFetch(`/api/admin/certificates/${encodeURIComponent(certificateId)}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export async function updateCertificateDetails(
  certificateId: string,
  updates: Partial<{
    studentName: string;
    internshipTitle: string;
    duration: string;
    completionDate: string;
    organizationName: string;
    authorizedSignatory: string;
    verificationUrl: string;
    status: 'Issued' | 'Revoked';
  }>
): Promise<Certificate> {
  const res = await apiFetch<{ certificate: Certificate }>(
    `/api/admin/certificates/${encodeURIComponent(certificateId)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    }
  );
  return res.certificate;
}

// --- Super Admin Staff Governance ---

export interface StaffAccountSummary {
  uid: string;
  fullName: string;
  email: string;
  role: 'admin' | 'super_admin';
  degree: string;
  phoneNumber: string;
  internshipStatus: UserProfile['internshipStatus'];
  visiblePassword?: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function fetchStaffAccounts(): Promise<StaffAccountSummary[]> {
  const res = await apiFetch<{ staff: StaffAccountSummary[] }>('/api/super-admin/staff');
  return res.staff || [];
}

export async function createStaffAccount(params: {
  fullName: string;
  email: string;
  password: string;
  role: 'admin' | 'super_admin';
  title?: string;
  phoneNumber?: string;
}): Promise<StaffAccountSummary> {
  const res = await apiFetch<{ staff: StaffAccountSummary }>('/api/super-admin/staff', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.staff;
}

export async function updateStaffAccount(
  uid: string,
  updates: {
    fullName?: string;
    title?: string;
    phoneNumber?: string;
    role?: 'admin' | 'super_admin';
    internshipStatus?: 'Active' | 'Suspended' | 'Pending';
    newPassword?: string;
  }
): Promise<StaffAccountSummary> {
  const res = await apiFetch<{ staff: StaffAccountSummary }>(
    `/api/super-admin/staff/${encodeURIComponent(uid)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    }
  );
  return res.staff;
}

export async function deleteStaffAccount(uid: string): Promise<void> {
  await apiFetch(`/api/super-admin/staff/${encodeURIComponent(uid)}`, {
    method: 'DELETE',
  });
}

// --- Super Admin Student & Ownership Governance ---

export async function createStudentBySuperAdmin(params: {
  fullName: string;
  email: string;
  password: string;
  phoneNumber?: string;
  collegeName?: string;
  degree?: string;
  graduationYear?: number;
  internshipStatus?: UserProfile['internshipStatus'];
  programId?: string;
  assignedFacultyUid?: string;
}): Promise<UserProfile> {
  const res = await apiFetch<{ student: UserProfile }>('/api/super-admin/students', {
    method: 'POST',
    body: JSON.stringify(params),
  });
  return res.student;
}

export async function updateStudentBySuperAdmin(
  uid: string,
  updates: {
    fullName?: string;
    email?: string;
    phoneNumber?: string;
    collegeName?: string;
    degree?: string;
    graduationYear?: number;
    internshipStatus?: UserProfile['internshipStatus'];
    programId?: string;
    assignedFacultyUid?: string;
    newPassword?: string;
  }
): Promise<UserProfile> {
  const res = await apiFetch<{ student: UserProfile }>(
    `/api/super-admin/students/${encodeURIComponent(uid)}`,
    {
      method: 'PUT',
      body: JSON.stringify(updates),
    }
  );
  return res.student;
}

export async function deleteStudentBySuperAdmin(uid: string): Promise<void> {
  await apiFetch(`/api/super-admin/students/${encodeURIComponent(uid)}`, {
    method: 'DELETE',
  });
}

export async function assignModuleFaculty(
  moduleId: string,
  facultyUid: string
): Promise<SyllabusModule> {
  const res = await apiFetch<{ module: SyllabusModule }>(
    `/api/super-admin/modules/${encodeURIComponent(moduleId)}/faculty`,
    {
      method: 'PUT',
      body: JSON.stringify({ facultyUid }),
    }
  );
  return res.module;
}

export async function assignAssignmentFaculty(
  assignmentId: string,
  facultyUid: string
): Promise<Assignment> {
  const res = await apiFetch<{ assignment: Assignment }>(
    `/api/super-admin/assignments/${encodeURIComponent(assignmentId)}/faculty`,
    {
      method: 'PUT',
      body: JSON.stringify({ facultyUid }),
    }
  );
  return res.assignment;
}

// --- Super Admin Credential Vault, Approvals & Password Recovery ---

export async function fetchManagedCredentials(): Promise<{
  accounts: ManagedAccountSummary[];
  resetRequests: PasswordResetRequest[];
}> {
  return apiFetch<{
    accounts: ManagedAccountSummary[];
    resetRequests: PasswordResetRequest[];
  }>('/api/super-admin/credentials');
}

export async function approvePendingAccount(uid: string): Promise<ManagedAccountSummary> {
  const res = await apiFetch<{ account: ManagedAccountSummary }>(
    `/api/super-admin/approvals/${encodeURIComponent(uid)}/approve`,
    { method: 'POST' }
  );
  return res.account;
}

export async function declinePendingAccount(uid: string): Promise<ManagedAccountSummary> {
  const res = await apiFetch<{ account: ManagedAccountSummary }>(
    `/api/super-admin/approvals/${encodeURIComponent(uid)}/decline`,
    { method: 'POST' }
  );
  return res.account;
}

export async function regenerateAccountPassword(
  uid: string
): Promise<{ account: ManagedAccountSummary; newPassword: string }> {
  return apiFetch<{ account: ManagedAccountSummary; newPassword: string }>(
    `/api/super-admin/accounts/${encodeURIComponent(uid)}/regenerate-password`,
    { method: 'POST' }
  );
}

export async function changeAccountPassword(
  uid: string,
  newPassword: string
): Promise<{ account: ManagedAccountSummary; newPassword: string }> {
  return apiFetch<{ account: ManagedAccountSummary; newPassword: string }>(
    `/api/super-admin/accounts/${encodeURIComponent(uid)}/password`,
    {
      method: 'PUT',
      body: JSON.stringify({ newPassword }),
    }
  );
}

export async function issuePasswordResetCode(
  requestId: string
): Promise<{ resetRequest: PasswordResetRequest; issuedCode: string }> {
  return apiFetch<{ resetRequest: PasswordResetRequest; issuedCode: string }>(
    `/api/super-admin/password-resets/${encodeURIComponent(requestId)}/issue-code`,
    { method: 'POST' }
  );
}

export async function dismissPasswordResetRequest(requestId: string): Promise<void> {
  await apiFetch(`/api/super-admin/password-resets/${encodeURIComponent(requestId)}`, {
    method: 'DELETE',
  });
}
