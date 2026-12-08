import express, { type Request, type Response, type NextFunction } from 'express';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };
import { SAMPLE_DATASETS } from './src/lib/sampleDatasets.ts';

if (!getApps().length) {
  initializeApp({
    projectId: firebaseConfig.projectId,
  });
}

const adminAuth = getAuth();

const app = express();
const PORT = 3000;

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
      cb(new Error('Unsupported file format. Allowed: XLSX, XLS, CSV, SQL, IPYNB, PY, PDF, PBIX, TWB, TWBX, JSON, TXT.'));
      return;
    }
    cb(null, true);
  },
});

interface AuthenticatedRequest extends Request {
  user?: DecodedIdToken;
}

const requireFirebaseAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing authentication token' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired token' });
  }
};

app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/files/upload', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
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

app.get('/api/files/:storedName', requireFirebaseAuth, (req: AuthenticatedRequest, res: Response) => {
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
