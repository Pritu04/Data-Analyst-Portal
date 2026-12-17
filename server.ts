import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { SAMPLE_DATASETS } from './src/lib/sampleDatasets.ts';
import { isStaffRole } from './src/types/portal.ts';
import {
  type SessionPayload,
  adminEvaluateSubmission,
  adminUpdateStudentStatus,
  approveUserAccount,
  assignAssignmentFaculty,
  assignModuleFaculty,
  changeUserPasswordBySuperAdmin,
  completePasswordResetWithCode,
  createAssignmentFile,
  createLessonResource,
  createStaffAccount,
  createStudentBySuperAdmin,
  declineUserAccount,
  deleteAnnouncement,
  deleteAssignment,
  deleteLesson,
  deleteLessonNote,
  deleteLessonResource,
  deleteModule,
  deleteProject,
  deleteQuiz,
  deleteQuizQuestion,
  deleteStaffAccount,
  deleteStudentBySuperAdmin,
  dismissPasswordResetRequest,
  getAuthSetupStatus,
  getBootstrapData,
  getStorageMode,
  getStoreHealth,
  getUserProfileByUid,
  initializePortalStore,
  issueCertificate,
  issuePasswordResetCode,
  listAllManagedCredentials,
  listPasswordResetRequests,
  listStaffAccounts,
  loginWithCredentials,
  lookupPasswordResetAccount,
  regenerateUserPassword,
  registerAccount,
  requestPasswordReset,
  resetPasswordInbuilt,
  saveAnnouncement,
  saveAssignment,
  saveLesson,
  saveLessonNote,
  saveModule,
  saveProgram,
  saveProject,
  saveQuiz,
  saveQuizQuestion,
  setupFirstAdmin,
  shutdownPortalStore,
  submitAssignmentWork,
  submitProjectWork,
  submitQuizAttempt,
  syncCohortLeaderboard,
  syncCurriculumFromAdmin,
  syncOwnLeaderboard,
  toggleLessonCompletion,
  updateCertificateDetails,
  updateCertificateStatus,
  updateStaffAccount,
  updateStudentBySuperAdmin,
  updateStudentProfile,
  verifyCertificateById,
  verifySessionToken,
} from './server/portalStore.ts';

const app = express();
app.set('trust proxy', 1);
const PORT = Number(process.env.PORT) || 3000;

const uploadsDir = process.env.UPLOADS_DIR
  ? path.resolve(process.env.UPLOADS_DIR)
  : path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_EXTENSIONS = new Set([
  '.xlsx',
  '.xls',
  '.csv',
  '.sql',
  '.ipynb',
  '.pdf',
  '.json',
  '.txt',
  '.pbix',
  '.py',
  '.twb',
  '.twbx',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.bin';
    const uniqueName = `${Date.now()}_${crypto.randomBytes(8).toString('hex')}${safeExt}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 15 * 1024 * 1024, // 15 MB
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(
        new Error(
          'Unsupported file format. Allowed: XLSX, XLS, CSV, SQL, IPYNB, PY, PDF, PBIX, TWB, TWBX, JSON, TXT.'
        )
      );
      return;
    }
    cb(null, true);
  },
});

interface AuthenticatedRequest extends Request {
  user?: SessionPayload;
}

const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const payload = await verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
    return;
  }
  req.user = payload;
  next();
};

const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || !isStaffRole(req.user.role)) {
    res.status(403).json({ error: 'Forbidden: Faculty or Administrator privileges required' });
    return;
  }
  next();
};

const requireSuperAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'super_admin') {
    res.status(403).json({ error: 'Forbidden: Super Admin privileges required' });
    return;
  }
  next();
};

function sendError(res: Response, err: unknown, fallbackMessage = 'Request failed') {
  const status =
    err && typeof err === 'object' && 'statusCode' in err && typeof err.statusCode === 'number'
      ? err.statusCode
      : 400;
  const message = err instanceof Error ? err.message : fallbackMessage;
  res.status(status).json({ error: message });
}

app.use(express.json({ limit: '1mb' }));

// --- Health & Public Endpoints ---

app.get(['/api/health', '/healthz'], async (_req, res) => {
  const health = await getStoreHealth();
  if (!health.ok) {
    res.status(503).json({ status: 'error', storage: health.storage });
    return;
  }
  res.json({ status: 'ok', storage: health.storage, uptime: Math.round(process.uptime()) });
});

app.get('/api/datasets/:slug', (req: Request, res: Response) => {
  const { slug } = req.params;
  const dataset = SAMPLE_DATASETS[slug];
  if (!dataset) {
    res.status(404).json({ error: 'Dataset not found' });
    return;
  }
  res.setHeader('Content-Type', dataset.contentType);
  res.setHeader('Content-Disposition', `attachment; filename="${dataset.fileName}"`);
  res.send(dataset.content);
});

app.get('/api/certificates/verify/:certificateId', (req: Request, res: Response) => {
  const cert = verifyCertificateById(req.params.certificateId || '');
  if (!cert) {
    res.status(404).json({ certificate: null });
    return;
  }
  res.json({ certificate: cert });
});

// --- Auth Endpoints ---

app.get('/api/auth/status', (_req, res) => {
  res.json(getAuthSetupStatus());
});

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const result = await registerAccount(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    sendError(res, err, 'Unable to register account.');
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password, expectedRole } = req.body || {};
    const normalizedExpected =
      expectedRole === 'admin' ||
      expectedRole === 'student' ||
      expectedRole === 'super_admin' ||
      expectedRole === 'staff'
        ? expectedRole
        : undefined;
    const result = await loginWithCredentials({
      email: String(email || ''),
      password: String(password || ''),
      expectedRole: normalizedExpected,
    });
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to sign in.');
  }
});

app.post('/api/auth/admin-setup', async (req: Request, res: Response) => {
  try {
    const result = await setupFirstAdmin(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    sendError(res, err, 'Unable to initialize Super Admin account.');
  }
});

app.post('/api/auth/forgot-password/lookup', (req: Request, res: Response) => {
  try {
    const result = lookupPasswordResetAccount(
      String(req.body?.identifier || req.body?.email || '')
    );
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to look up account.');
  }
});

app.post('/api/auth/forgot-password', async (req: Request, res: Response) => {
  try {
    const result = await requestPasswordReset({
      identifier: String(req.body?.identifier || req.body?.email || ''),
      note: typeof req.body?.note === 'string' ? req.body.note : undefined,
    });
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to submit password reset request.');
  }
});

app.post('/api/auth/reset-password-inbuilt', async (req: Request, res: Response) => {
  try {
    const result = await resetPasswordInbuilt({
      email: String(req.body?.email || ''),
      phoneNumber: String(req.body?.phoneNumber || ''),
      recoveryPin: typeof req.body?.recoveryPin === 'string' ? req.body.recoveryPin : undefined,
      newPassword: String(req.body?.newPassword || ''),
    });
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to verify recovery details and update password.');
  }
});

app.post('/api/auth/reset-password', async (req: Request, res: Response) => {
  try {
    const result = await completePasswordResetWithCode({
      identifier: String(req.body?.identifier || req.body?.email || ''),
      resetCode: String(req.body?.resetCode || ''),
      newPassword: String(req.body?.newPassword || ''),
    });
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to reset password.');
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const profile = getUserProfileByUid(req.user!.uid);
  if (!profile) {
    res.status(404).json({ error: 'Profile not found' });
    return;
  }
  res.json({
    user: { uid: req.user!.uid, email: req.user!.email, role: req.user!.role },
    profile,
  });
});

// --- File Upload & Download ---

app.post('/api/files/upload', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  upload.single('file')(req, res, (err: unknown) => {
    if (err) {
      const message = err instanceof Error ? err.message : 'File upload failed';
      res.status(400).json({ error: message });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'No file uploaded' });
      return;
    }
    const ext = path.extname(req.file.originalname).toLowerCase().replace('.', '').toUpperCase();
    res.json({
      fileName: req.file.originalname.slice(0, 180),
      storedName: req.file.filename,
      fileUrl: `/api/files/${req.file.filename}`,
      fileType: ext || 'FILE',
      fileSize: req.file.size,
    });
  });
});

app.get('/api/files/:storedName', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const { storedName } = req.params;
  if (!storedName || !/^[a-zA-Z0-9_.\-]+$/.test(storedName)) {
    res.status(400).json({ error: 'Invalid file identifier' });
    return;
  }

  const resolvedPath = path.resolve(uploadsDir, storedName);
  if (!resolvedPath.startsWith(uploadsDir + path.sep)) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  if (!fs.existsSync(resolvedPath)) {
    res.status(404).json({ error: 'File not found' });
    return;
  }

  res.download(resolvedPath, storedName);
});

// --- Portal Authenticated Routes ---

app.get('/api/portal/bootstrap', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const isAdmin = isStaffRole(req.user!.role);
    res.json(getBootstrapData(req.user!.uid, isAdmin));
  } catch (err) {
    sendError(res, err, 'Unable to load portal data.');
  }
});

app.put('/api/profile', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = await updateStudentProfile(req.user!.uid, req.body || {});
    res.json({ profile: updated });
  } catch (err) {
    sendError(res, err, 'Unable to update profile.');
  }
});

app.post('/api/lesson-progress/toggle', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { lessonId, moduleId, completed } = req.body || {};
    const record = await toggleLessonCompletion({
      studentUid: req.user!.uid,
      lessonId: String(lessonId || ''),
      moduleId: String(moduleId || ''),
      completed: Boolean(completed),
    });
    res.json({ lessonProgress: record });
  } catch (err) {
    sendError(res, err, 'Unable to update lesson progress.');
  }
});

app.post('/api/lesson-notes', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { lessonId, moduleId, title, contentHtml } = req.body || {};
    const result = await saveLessonNote({
      studentUid: req.user!.uid,
      lessonId: String(lessonId || ''),
      moduleId: String(moduleId || ''),
      title: typeof title === 'string' ? title : undefined,
      contentHtml: typeof contentHtml === 'string' ? contentHtml : '',
    });
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to save lesson notes.');
  }
});

app.delete(
  '/api/lesson-notes/:lessonId',
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const deleted = await deleteLessonNote({
        studentUid: req.user!.uid,
        lessonId: String(req.params.lessonId || ''),
      });
      res.json({ ok: true, deleted });
    } catch (err) {
      sendError(res, err, 'Unable to delete lesson notes.');
    }
  }
);

app.post('/api/leaderboard/sync-own', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const leaderboard = await syncOwnLeaderboard(req.user!.uid);
    res.json({ leaderboard });
  } catch (err) {
    sendError(res, err, 'Unable to sync leaderboard.');
  }
});

app.post('/api/assignments/:id/submit', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const profile = getUserProfileByUid(req.user!.uid);
    const { status, fileName, fileUrl, fileType, fileSize, notes } = req.body || {};
    const submission = await submitAssignmentWork({
      assignmentId: req.params.id,
      studentUid: req.user!.uid,
      studentName: profile?.fullName || req.user!.email,
      status: status === 'In Progress' ? 'In Progress' : 'Submitted',
      fileName: String(fileName || ''),
      fileUrl: String(fileUrl || ''),
      fileType: String(fileType || ''),
      fileSize: Number(fileSize) || 0,
      notes: String(notes || ''),
    });
    res.json({ submission });
  } catch (err) {
    sendError(res, err, 'Unable to submit assignment.');
  }
});

app.post('/api/projects/:id/submit', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const profile = getUserProfileByUid(req.user!.uid);
    const { fileName, fileUrl, fileType, repoOrDashboardUrl, notes } = req.body || {};
    const submission = await submitProjectWork({
      projectId: req.params.id,
      studentUid: req.user!.uid,
      studentName: profile?.fullName || req.user!.email,
      fileName: String(fileName || ''),
      fileUrl: String(fileUrl || ''),
      fileType: String(fileType || ''),
      repoOrDashboardUrl: String(repoOrDashboardUrl || ''),
      notes: String(notes || ''),
    });
    res.json({ submission });
  } catch (err) {
    sendError(res, err, 'Unable to submit project.');
  }
});

app.post('/api/quizzes/:id/attempt', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const profile = getUserProfileByUid(req.user!.uid);
    const { answers, timeSpentSeconds } = req.body || {};
    const attempt = await submitQuizAttempt({
      quizId: req.params.id,
      studentUid: req.user!.uid,
      studentName: profile?.fullName || req.user!.email,
      answers: Array.isArray(answers) ? answers : [],
      timeSpentSeconds: Number(timeSpentSeconds) || 0,
    });
    res.json({ attempt });
  } catch (err) {
    sendError(res, err, 'Unable to submit quiz attempt.');
  }
});

// --- Admin Routes ---

app.put(
  '/api/admin/students/:uid/status',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await adminUpdateStudentStatus(
        req.params.uid,
        req.body?.internshipStatus,
        req.user!.role
      );
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to update student status.');
    }
  }
);

app.post(
  '/api/admin/programs',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...program } = req.body || {};
      const saved = await saveProgram(program, id ? String(id) : undefined);
      res.json({ program: saved });
    } catch (err) {
      sendError(res, err, 'Unable to save program.');
    }
  }
);

app.post(
  '/api/admin/modules',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...mod } = req.body || {};
      const savedId = await saveModule(mod, id ? String(id) : undefined, {
        uid: req.user!.uid,
        role: req.user!.role,
      });
      res.json({ id: savedId });
    } catch (err) {
      sendError(res, err, 'Unable to save module.');
    }
  }
);

app.delete(
  '/api/admin/modules/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteModule(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete module.');
    }
  }
);

app.post(
  '/api/admin/lessons',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...les } = req.body || {};
      const savedId = await saveLesson(les, id ? String(id) : undefined);
      res.json({ id: savedId });
    } catch (err) {
      sendError(res, err, 'Unable to save lesson.');
    }
  }
);

app.delete(
  '/api/admin/lessons/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteLesson(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete lesson.');
    }
  }
);

app.post(
  '/api/admin/lesson-resources',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = await createLessonResource(req.body || {});
      res.json({ id });
    } catch (err) {
      sendError(res, err, 'Unable to create lesson resource.');
    }
  }
);

app.delete(
  '/api/admin/lesson-resources/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteLessonResource(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete lesson resource.');
    }
  }
);

app.post(
  '/api/admin/assignments',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...asgn } = req.body || {};
      const savedId = await saveAssignment(asgn, id ? String(id) : undefined, {
        uid: req.user!.uid,
        role: req.user!.role,
      });
      res.json({ id: savedId });
    } catch (err) {
      sendError(res, err, 'Unable to save assignment.');
    }
  }
);

app.delete(
  '/api/admin/assignments/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteAssignment(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete assignment.');
    }
  }
);

app.post(
  '/api/admin/assignment-files',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = await createAssignmentFile(req.body || {});
      res.json({ id });
    } catch (err) {
      sendError(res, err, 'Unable to create assignment file.');
    }
  }
);

app.post(
  '/api/admin/evaluations',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await adminEvaluateSubmission({
        ...(req.body || {}),
        evaluatorUid: req.user!.uid,
      });
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to save evaluation.');
    }
  }
);

app.post(
  '/api/admin/leaderboard/sync',
  requireAuth,
  requireAdmin,
  async (_req: AuthenticatedRequest, res: Response) => {
    try {
      const leaderboard = await syncCohortLeaderboard();
      res.json({ leaderboard });
    } catch (err) {
      sendError(res, err, 'Unable to sync cohort leaderboard.');
    }
  }
);

app.post(
  '/api/admin/projects',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...proj } = req.body || {};
      const savedId = await saveProject(proj, id ? String(id) : undefined);
      res.json({ id: savedId });
    } catch (err) {
      sendError(res, err, 'Unable to save project.');
    }
  }
);

app.delete(
  '/api/admin/projects/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteProject(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete project.');
    }
  }
);

app.post(
  '/api/admin/quizzes',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...quiz } = req.body || {};
      const savedId = await saveQuiz(quiz, id ? String(id) : undefined);
      res.json({ id: savedId });
    } catch (err) {
      sendError(res, err, 'Unable to save quiz.');
    }
  }
);

app.delete(
  '/api/admin/quizzes/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteQuiz(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete quiz.');
    }
  }
);

app.post(
  '/api/admin/quiz-questions',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...qq } = req.body || {};
      const savedId = await saveQuizQuestion(qq, id ? String(id) : undefined);
      res.json({ id: savedId });
    } catch (err) {
      sendError(res, err, 'Unable to save quiz question.');
    }
  }
);

app.delete(
  '/api/admin/quiz-questions/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteQuizQuestion(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete quiz question.');
    }
  }
);

app.post(
  '/api/admin/announcements',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...ann } = req.body || {};
      const savedId = await saveAnnouncement(
        { ...ann, authorUid: req.user!.uid },
        id ? String(id) : undefined
      );
      res.json({ id: savedId });
    } catch (err) {
      sendError(res, err, 'Unable to save announcement.');
    }
  }
);

app.delete(
  '/api/admin/announcements/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteAnnouncement(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete announcement.');
    }
  }
);

app.post(
  '/api/admin/certificates/issue',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const certificate = await issueCertificate({
        ...(req.body || {}),
        issuedByUid: req.user!.uid,
      });
      res.json({ certificate });
    } catch (err) {
      sendError(res, err, 'Unable to issue certificate.');
    }
  }
);

app.put(
  '/api/admin/certificates/:id/status',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await updateCertificateStatus(req.params.id, req.body?.status);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to update certificate status.');
    }
  }
);

app.put(
  '/api/admin/certificates/:id',
  requireAuth,
  requireAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const payload = { ...(req.body || {}) };
      if (req.user!.role !== 'super_admin') {
        delete payload.status;
      }
      const certificate = await updateCertificateDetails(req.params.id, payload);
      res.json({ certificate });
    } catch (err) {
      sendError(res, err, 'Unable to update certificate details.');
    }
  }
);

app.post(
  '/api/admin/seed',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await syncCurriculumFromAdmin(req.user!.uid);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Unable to synchronize curriculum.');
    }
  }
);

// --- Super Admin Governance Routes ---

app.get(
  '/api/super-admin/staff',
  requireAuth,
  requireSuperAdmin,
  (_req: AuthenticatedRequest, res: Response) => {
    try {
      res.json({ staff: listStaffAccounts() });
    } catch (err) {
      sendError(res, err, 'Unable to load faculty and admin accounts.');
    }
  }
);

app.post(
  '/api/super-admin/staff',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const staff = await createStaffAccount(req.body || {});
      res.status(201).json({ staff });
    } catch (err) {
      sendError(res, err, 'Unable to create faculty or admin account.');
    }
  }
);

app.put(
  '/api/super-admin/staff/:uid',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const staff = await updateStaffAccount(req.params.uid, req.user!.uid, req.body || {});
      res.json({ staff });
    } catch (err) {
      sendError(res, err, 'Unable to update faculty or admin account.');
    }
  }
);

app.delete(
  '/api/super-admin/staff/:uid',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteStaffAccount(req.params.uid, req.user!.uid);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete faculty or admin account.');
    }
  }
);

app.post(
  '/api/super-admin/students',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const student = await createStudentBySuperAdmin(req.body || {});
      res.status(201).json({ student });
    } catch (err) {
      sendError(res, err, 'Unable to create student account.');
    }
  }
);

app.put(
  '/api/super-admin/students/:uid',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const student = await updateStudentBySuperAdmin(req.params.uid, req.body || {});
      res.json({ student });
    } catch (err) {
      sendError(res, err, 'Unable to update student account.');
    }
  }
);

app.delete(
  '/api/super-admin/students/:uid',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await deleteStudentBySuperAdmin(req.params.uid);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to delete student account.');
    }
  }
);

app.put(
  '/api/super-admin/modules/:id/faculty',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const module = await assignModuleFaculty(
        req.params.id,
        typeof req.body?.facultyUid === 'string' ? req.body.facultyUid : ''
      );
      res.json({ module });
    } catch (err) {
      sendError(res, err, 'Unable to assign module faculty.');
    }
  }
);

app.put(
  '/api/super-admin/assignments/:id/faculty',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const assignment = await assignAssignmentFaculty(
        req.params.id,
        typeof req.body?.facultyUid === 'string' ? req.body.facultyUid : ''
      );
      res.json({ assignment });
    } catch (err) {
      sendError(res, err, 'Unable to assign assignment faculty.');
    }
  }
);

app.get(
  '/api/super-admin/credentials',
  requireAuth,
  requireSuperAdmin,
  (_req: AuthenticatedRequest, res: Response) => {
    try {
      res.json({
        accounts: listAllManagedCredentials(),
        resetRequests: listPasswordResetRequests(),
      });
    } catch (err) {
      sendError(res, err, 'Unable to load account credentials and reset requests.');
    }
  }
);

app.post(
  '/api/super-admin/approvals/:uid/approve',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const account = await approveUserAccount(req.params.uid);
      res.json({ account });
    } catch (err) {
      sendError(res, err, 'Unable to approve account.');
    }
  }
);

app.post(
  '/api/super-admin/approvals/:uid/decline',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const account = await declineUserAccount(req.params.uid, req.user!.uid);
      res.json({ account });
    } catch (err) {
      sendError(res, err, 'Unable to suspend or decline account.');
    }
  }
);

app.post(
  '/api/super-admin/accounts/:uid/regenerate-password',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await regenerateUserPassword(req.params.uid);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Unable to regenerate password.');
    }
  }
);

app.put(
  '/api/super-admin/accounts/:uid/password',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await changeUserPasswordBySuperAdmin(
        req.params.uid,
        String(req.body?.newPassword || '')
      );
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Unable to update account password.');
    }
  }
);

app.post(
  '/api/super-admin/password-resets/:id/issue-code',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = await issuePasswordResetCode(req.params.id);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Unable to issue password reset verification code.');
    }
  }
);

app.delete(
  '/api/super-admin/password-resets/:id',
  requireAuth,
  requireSuperAdmin,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      await dismissPasswordResetRequest(req.params.id);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to dismiss password reset request.');
    }
  }
);

// --- Server Startup ---

async function startServer() {
  await initializePortalStore();

  const httpServer = http.createServer(app);

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Data Analyst Internship Portal server running on http://0.0.0.0:${PORT} (storage: ${getStorageMode()})`
    );
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down HTTP server gracefully...`);
    httpServer.close(async () => {
      await shutdownPortalStore().catch(() => {});
      process.exit(0);
    });
    setTimeout(() => process.exit(0), 5000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startServer().catch((err) => {
  console.error('Failed to start Data Analyst Internship Portal server:', err instanceof Error ? err.message : err);
  process.exit(1);
});
