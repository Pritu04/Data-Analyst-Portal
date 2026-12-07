// Security Verification Specification Test Suite for Data Analyst Internship Portal
// Maps each of the 12 "Dirty Dozen" adversarial payloads to expected PERMISSION_DENIED outcomes.

export interface SecurityTestVector {
  id: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: 'student' | 'other_student' | 'unverified_email_spoof' | 'anonymous';
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedBy: string;
}

export const DIRTY_DOZEN_TESTS: SecurityTestVector[] = [
  {
    id: 'DD-01-self-assigned-admin',
    collection: 'profiles',
    operation: 'create',
    actor: 'student',
    payload: { uid: 'stu_1', role: 'admin', internshipStatus: 'Active' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "incoming().role == 'student' on non-admin profile creation",
  },
  {
    id: 'DD-02-role-escalation-update',
    collection: 'profiles',
    operation: 'update',
    actor: 'student',
    payload: { role: 'admin', internshipStatus: 'Completed' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "affectedKeys().hasOnly(['fullName','phoneNumber','collegeName','degree','graduationYear','updatedAt'])",
  },
  {
    id: 'DD-03-cross-student-pii-read',
    collection: 'profiles',
    operation: 'get',
    actor: 'other_student',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isOwner(userId) || isAdmin()',
  },
  {
    id: 'DD-04-unverified-admin-email-spoof',
    collection: 'modules',
    operation: 'create',
    actor: 'unverified_email_spoof',
    payload: { weekNumber: 1, title: 'Spoofed Module' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isVerifiedUser() requires request.auth.token.email_verified == true inside isAdmin()',
  },
  {
    id: 'DD-05-shadow-ghost-field',
    collection: 'assignment_submissions',
    operation: 'create',
    actor: 'student',
    payload: { assignmentId: 'asgn_1', studentUid: 'stu_1', isVerified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidAssignmentSubmission() data.keys().hasOnly([...])',
  },
  {
    id: 'DD-06-student-self-evaluation',
    collection: 'evaluations',
    operation: 'create',
    actor: 'student',
    payload: { targetType: 'assignment', marks: 100, maxMarks: 100 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'allow create: if isAdmin()',
  },
  {
    id: 'DD-07-disabled-submission-bypass',
    collection: 'assignment_submissions',
    operation: 'create',
    actor: 'student',
    payload: { assignmentId: 'asgn_disabled', studentUid: 'stu_1', status: 'Submitted' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'get(...assignments/$(incoming().assignmentId)).data.submissionsEnabled == true',
  },
  {
    id: 'DD-08-terminal-state-bypass',
    collection: 'assignment_submissions',
    operation: 'update',
    actor: 'student',
    payload: { status: 'Submitted', fileName: 'tampered.csv' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "existing().status in ['Not Started', 'In Progress', 'Resubmission Required']",
  },
  {
    id: 'DD-09-fake-certificate-forgery',
    collection: 'certificates',
    operation: 'create',
    actor: 'student',
    payload: { certificateId: 'CERT-FAKE', studentUid: 'stu_1', status: 'Issued' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'allow create: if isAdmin()',
  },
  {
    id: 'DD-10-oversized-id-poisoning',
    collection: 'modules',
    operation: 'get',
    actor: 'student',
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "isValidId() enforces <= 128 chars and ^[a-zA-Z0-9_\\-]+$",
  },
  {
    id: 'DD-11-unbounded-array-injection',
    collection: 'quiz_attempts',
    operation: 'create',
    actor: 'student',
    payload: { answers: new Array(500).fill(0) },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'isValidBoundedList(data.answers, 100)',
  },
  {
    id: 'DD-12-forged-client-timestamp',
    collection: 'lesson_progress',
    operation: 'create',
    actor: 'student',
    payload: { completedAt: '2020-01-01T00:00:00Z' },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: 'incoming().completedAt == request.time',
  },
  {
    id: 'DD-13-leaderboard-score-spoofing',
    collection: 'leaderboard',
    operation: 'update',
    actor: 'student',
    payload: { avgAssignmentScore: 100, evaluatedAssignments: 10 },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedBy: "affectedKeys().hasOnly(['displayName', 'completedLessons', 'updatedAt'])",
  },
];
