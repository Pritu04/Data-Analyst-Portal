import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { SAMPLE_DATASETS } from './src/lib/sampleDatasets.ts';
import {
  type SessionPayload,
  adminEvaluateSubmission,
  adminUpdateStudentStatus,
  createAssignmentFile,
  createLessonResource,
  deleteAnnouncement,
  deleteAssignment,
  deleteLesson,
  deleteLessonResource,
  deleteModule,
  deleteProject,
  deleteQuiz,
  deleteQuizQuestion,
  getAuthSetupStatus,
  getBootstrapData,
  getUserProfileByUid,
  initializePortalStore,
  issueCertificate,
  loginAsDemoRole,
  loginWithCredentials,
  registerStudentAccount,
  saveAnnouncement,
  saveAssignment,
  saveLesson,
  saveModule,
  saveProgram,
  saveProject,
  saveQuiz,
  saveQuizQuestion,
  setupFirstAdmin,
  submitAssignmentWork,
  submitProjectWork,
  submitQuizAttempt,
  syncCohortLeaderboard,
  syncCurriculumFromAdmin,
  syncOwnLeaderboard,
  toggleLessonCompletion,
  updateCertificateStatus,
  updateStudentProfile,
  verifyCertificateById,
  verifySessionToken,
} from './server/portalStore.ts';

initializePortalStore();

const app = express();
const PORT = Number(process.env.PORT) || 3000;

const uploadsDir = path.resolve(process.cwd(), 'uploads');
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

const requireAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session' });
    return;
  }
  req.user = payload;
  next();
};

const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'admin') {
    res.status(403).json({ error: 'Forbidden: Administrator privileges required' });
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

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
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

app.post('/api/auth/register', (req: Request, res: Response) => {
  try {
    const result = registerStudentAccount(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    sendError(res, err, 'Unable to register account.');
  }
});

app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { email, password, expectedRole } = req.body || {};
    const result = loginWithCredentials({
      email: String(email || ''),
      password: String(password || ''),
      expectedRole:
        expectedRole === 'admin' || expectedRole === 'student' ? expectedRole : undefined,
    });
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to sign in.');
  }
});

app.post('/api/auth/admin-setup', (req: Request, res: Response) => {
  try {
    const result = setupFirstAdmin(req.body || {});
    res.status(201).json(result);
  } catch (err) {
    sendError(res, err, 'Unable to initialize administrator account.');
  }
});

app.post('/api/auth/demo-login', (req: Request, res: Response) => {
  try {
    const role = req.body?.role === 'admin' ? 'admin' : req.body?.role === 'student' ? 'student' : null;
    if (!role) {
      res.status(400).json({ error: 'Please specify role: student or admin.' });
      return;
    }
    const result = loginAsDemoRole(role);
    res.json(result);
  } catch (err) {
    sendError(res, err, 'Unable to start demo session.');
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
    const isAdmin = req.user!.role === 'admin';
    res.json(getBootstrapData(req.user!.uid, isAdmin));
  } catch (err) {
    sendError(res, err, 'Unable to load portal data.');
  }
});

app.put('/api/profile', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const updated = updateStudentProfile(req.user!.uid, req.body || {});
    res.json({ profile: updated });
  } catch (err) {
    sendError(res, err, 'Unable to update profile.');
  }
});

app.post('/api/lesson-progress/toggle', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const { lessonId, moduleId, completed } = req.body || {};
    const record = toggleLessonCompletion({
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

app.post('/api/leaderboard/sync-own', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const leaderboard = syncOwnLeaderboard(req.user!.uid);
    res.json({ leaderboard });
  } catch (err) {
    sendError(res, err, 'Unable to sync leaderboard.');
  }
});

app.post('/api/assignments/:id/submit', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const profile = getUserProfileByUid(req.user!.uid);
    const { status, fileName, fileUrl, fileType, fileSize, notes } = req.body || {};
    const submission = submitAssignmentWork({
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

app.post('/api/projects/:id/submit', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const profile = getUserProfileByUid(req.user!.uid);
    const { fileName, fileUrl, fileType, repoOrDashboardUrl, notes } = req.body || {};
    const submission = submitProjectWork({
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

app.post('/api/quizzes/:id/attempt', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  try {
    const profile = getUserProfileByUid(req.user!.uid);
    const { answers, timeSpentSeconds } = req.body || {};
    const attempt = submitQuizAttempt({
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      adminUpdateStudentStatus(req.params.uid, req.body?.internshipStatus);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to update student status.');
    }
  }
);

app.post(
  '/api/admin/programs',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...program } = req.body || {};
      const saved = saveProgram(program, id ? String(id) : undefined);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...mod } = req.body || {};
      const savedId = saveModule(mod, id ? String(id) : undefined);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteModule(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...les } = req.body || {};
      const savedId = saveLesson(les, id ? String(id) : undefined);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteLesson(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = createLessonResource(req.body || {});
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteLessonResource(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...asgn } = req.body || {};
      const savedId = saveAssignment(asgn, id ? String(id) : undefined);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteAssignment(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = createAssignmentFile(req.body || {});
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      adminEvaluateSubmission({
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
  (_req: AuthenticatedRequest, res: Response) => {
    try {
      const leaderboard = syncCohortLeaderboard();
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...proj } = req.body || {};
      const savedId = saveProject(proj, id ? String(id) : undefined);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteProject(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...quiz } = req.body || {};
      const savedId = saveQuiz(quiz, id ? String(id) : undefined);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteQuiz(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...qq } = req.body || {};
      const savedId = saveQuizQuestion(qq, id ? String(id) : undefined);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteQuizQuestion(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const { id, ...ann } = req.body || {};
      const savedId = saveAnnouncement(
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      deleteAnnouncement(req.params.id);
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
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const certificate = issueCertificate({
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
  requireAdmin,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      updateCertificateStatus(req.params.id, req.body?.status);
      res.json({ ok: true });
    } catch (err) {
      sendError(res, err, 'Unable to update certificate status.');
    }
  }
);

app.post(
  '/api/admin/seed',
  requireAuth,
  requireAdmin,
  (req: AuthenticatedRequest, res: Response) => {
    try {
      const result = syncCurriculumFromAdmin(req.user!.uid);
      res.json(result);
    } catch (err) {
      sendError(res, err, 'Unable to synchronize curriculum.');
    }
  }
);

// --- Server Startup ---

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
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
    console.log(`Data Analyst Internship Portal server running on http://localhost:${PORT}`);
  });
}

startServer();
