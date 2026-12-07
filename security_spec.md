# Security Specification & Hardened Firestore Rules TDD

## 1. Data Invariants
1. **Identity & Privilege Separation**: A student cannot create a `profiles/{uid}` document with `role: 'admin'`, nor update `role`, `internshipStatus`, or `uid` on an existing profile.
2. **PII Isolation**: `profiles` contains `email` and `phoneNumber`. Only the owning user (`request.auth.uid == userId`) or a verified admin (`isAdmin()`) may `get` or `list` profile records.
3. **Spoofed Admin Prevention**: Email-based bootstrapped admin privileges require `request.auth.token.email_verified == true`.
4. **Published Content Enforcement**: Students can only read `modules`, `lessons`, `lesson_resources`, `assignments`, `projects`, `quizzes`, and `announcements` where `isPublished == true`.
5. **Submission Ownership & Status Integrity**: Students can only create or read their own `lesson_progress`, `assignment_submissions`, `project_submissions`, and `quiz_attempts` (`studentUid == request.auth.uid`). Students cannot set `status` to `'Evaluated'` or modify `evaluations` or `certificates`.
6. **Parent Existence & Submissions Gate**: Creating an `assignment_submission` requires the referenced `assignmentId` document to exist and have `submissionsEnabled == true`.
7. **Temporal Integrity**: All `createdAt`, `updatedAt`, `submittedAt`, `completedAt`, `evaluatedAt`, `issuedAt`, and `enrolledAt` fields are validated against `request.time`.
8. **Size & Type Bounds**: Every string field enforces `.size()` limits, every ID path variable enforces `isValidId()`, and every array field enforces a `.size() <= MAX` bound.
9. **Leaderboard Integrity & PII Isolation**: `leaderboard/{studentUid}` stores only `displayName` and progress/score aggregates (no email/phone). Students may only update their own `displayName` and `completedLessons`, while assignment score aggregates can only be written by `isAdmin()`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Assigned Admin Role**: Student sends `POST /profiles/{uid}` with `role: "admin"`. Expected: `PERMISSION_DENIED`.
2. **Privilege Escalation Update**: Student sends `UPDATE /profiles/{uid}` changing `role` or `internshipStatus` to `"Completed"`. Expected: `PERMISSION_DENIED`.
3. **Cross-Student PII Read**: Student A requests `GET /profiles/{studentBUid}`. Expected: `PERMISSION_DENIED`.
4. **Unverified Admin Email Spoof**: Unverified account (`email_verified: false`) attempts admin write on `modules`. Expected: `PERMISSION_DENIED`.
5. **Shadow Ghost Field**: Student includes `isVerified: true` in `assignment_submissions` create payload. Expected: `PERMISSION_DENIED`.
6. **Student Self-Evaluation**: Student attempts `CREATE /evaluations/{id}` with `marks: 100`. Expected: `PERMISSION_DENIED`.
7. **Disabled Submission Bypass**: Student submits to an assignment where `submissionsEnabled: false`. Expected: `PERMISSION_DENIED`.
8. **Terminal State Bypass**: Student updates an `assignment_submission` whose status is already `'Evaluated'`. Expected: `PERMISSION_DENIED`.
9. **Fake Certificate Forgery**: Student attempts `CREATE /certificates/CERT-FAKE`. Expected: `PERMISSION_DENIED`.
10. **Oversized ID Poisoning**: User writes document with 500-char ID or invalid characters `../admin`. Expected: `PERMISSION_DENIED`.
11. **Unbounded Array Injection**: Payload includes 500 strings in `tasks` or `answers`. Expected: `PERMISSION_DENIED`.
12. **Client-Forged Timestamp**: Client sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`. Expected: `PERMISSION_DENIED`.
13. **Leaderboard Score Spoofing**: Student sends `UPDATE /leaderboard/{uid}` setting `avgAssignmentScore: 100` or `evaluatedAssignments: 10`. Expected: `PERMISSION_DENIED`.
