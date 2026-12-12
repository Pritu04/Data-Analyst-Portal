import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  Announcement,
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  AssignmentSubmissionEvent,
  Certificate,
  Evaluation,
  InternshipProgram,
  LeaderboardEntry,
  Lesson,
  LessonNote,
  LessonProgress,
  LessonResource,
  Project,
  ProjectSubmission,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  StaffProfileSummary,
  SyllabusModule,
  UserProfile,
  UserRole,
} from '../src/types/portal.ts';
import { isStaffRole } from '../src/types/portal.ts';
import { sanitizeRichTextHtml } from '../src/lib/richTextSanitizer.ts';
import {
  DEFAULT_PROGRAM_ID,
  buildSeedCurriculum,
} from '../src/lib/curriculumCatalog.ts';
import {
  checkPostgresHealth,
  closePostgresPool,
  getOrCreatePostgresSessionSecret,
  initializePostgresSchema,
  isPostgresConfigured,
  loadPortalStateFromPostgres,
  persistPortalStateToPostgres,
} from './postgresStorage.ts';

export interface StoredUser {
  uid: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  isDemo?: boolean;
  createdAt: string;
}

export interface SessionPayload {
  uid: string;
  email: string;
  role: UserRole;
  iat: number;
  exp: number;
}

interface PortalDbState {
  users: StoredUser[];
  profiles: UserProfile[];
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
  leaderboard: LeaderboardEntry[];
  meta: {
    version: number;
    curriculumSeeded: boolean;
    seededAt?: string;
  };
}

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'portal-db.json');

const SESSION_SECRET_FILE = path.join(DATA_DIR, '.session-secret');

function resolveFileSessionSecret(): string {
  const envSecret = process.env.SESSION_SECRET?.trim();
  if (envSecret && envSecret.length >= 16) {
    return envSecret;
  }
  try {
    if (fs.existsSync(SESSION_SECRET_FILE)) {
      const persisted = fs.readFileSync(SESSION_SECRET_FILE, 'utf8').trim();
      if (persisted.length >= 32) {
        return persisted;
      }
    }
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.writeFileSync(SESSION_SECRET_FILE, generated, { encoding: 'utf8', mode: 0o600 });
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

let activeSessionSecret = resolveFileSessionSecret();

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function nowIso(): string {
  return new Date().toISOString();
}

export function makeSafeId(prefix: string): string {
  const rand = crypto.randomBytes(4).toString('hex');
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_\-]/g, '_');
}

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase().slice(0, 160);
}

function normalizeBoundedString(
  raw: unknown,
  minLen: number,
  maxLen: number,
  fallback: string
): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().slice(0, maxLen);
  return cleaned.length >= minLen ? cleaned : fallback;
}

export function sanitizeSafeUrl(raw: unknown, allowEmpty = true): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().slice(0, 600);
  if (!trimmed) return allowEmpty ? '' : '';
  if (
    trimmed.startsWith('/api/files/') ||
    trimmed.startsWith('/api/datasets/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://')
  ) {
    return trimmed;
  }
  return '';
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex || !/^[0-9a-f]+$/i.test(expectedHex)) return false;
  const actualBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a).digest();
  const digestB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function signSessionToken(user: Pick<StoredUser, 'uid' | 'email' | 'role'>): string {
  const now = Date.now();
  const payload: SessionPayload = {
    uid: user.uid,
    email: user.email,
    role: user.role,
    iat: now,
    exp: now + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', activeSessionSecret)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  const expectedSig = crypto
    .createHmac('sha256', activeSessionSecret)
    .update(payloadB64)
    .digest('base64url');

  const sigBuf = Buffer.from(sigB64);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (!parsed.uid || !parsed.email || !parsed.role || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;

    const db = getDb();
    let user = db.users.find((u) => u.uid === parsed.uid);
    if (!user && parsed.uid === 'demo_student_01' && parsed.role === 'student') {
      const demo = ensureDemoStudentAccount(db);
      if (demo.changed) await persistDb(db);
      user = demo.user;
    } else if (!user && parsed.uid === 'demo_admin_01' && parsed.role === 'admin') {
      const demoAdmin = ensureDemoAdminAccount(db);
      if (demoAdmin.changed) await persistDb(db);
      user = demoAdmin.user;
    } else if (!user && parsed.uid === 'demo_super_admin_01' && parsed.role === 'super_admin') {
      const demoSuper = ensureDemoSuperAdminAccount(db);
      if (demoSuper.changed) await persistDb(db);
      user = demoSuper.user;
    }
    if (!user || user.role !== parsed.role) return null;
    if (isStaffRole(user.role)) {
      const profile = db.profiles.find((p) => p.uid === user!.uid);
      if (profile && profile.internshipStatus === 'Suspended') {
        return null;
      }
    }
    return parsed;
  } catch {
    return null;
  }
}

function emptyDbState(): PortalDbState {
  return {
    users: [],
    profiles: [],
    programs: [],
    modules: [],
    lessons: [],
    resources: [],
    lessonProgress: [],
    lessonNotes: [],
    assignments: [],
    assignmentFiles: [],
    assignmentSubmissions: [],
    evaluations: [],
    projects: [],
    projectSubmissions: [],
    quizzes: [],
    quizQuestions: [],
    quizAttempts: [],
    announcements: [],
    certificates: [],
    leaderboard: [],
    meta: {
      version: 4,
      curriculumSeeded: false,
    },
  };
}

const CURRENT_SEED_VERSION = 4;

let cachedDb: PortalDbState | null = null;
let postgresActive = false;

function persistDbToFile(state: PortalDbState): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

async function persistDb(state: PortalDbState): Promise<void> {
  if (postgresActive) {
    await persistPortalStateToPostgres(state);
    return;
  }
  persistDbToFile(state);
}

function upsertById<T extends { id: string }>(target: T[], incoming: T[]): { added: number; updated: number } {
  const indexMap = new Map(target.map((item, idx) => [item.id, idx]));
  let added = 0;
  let updated = 0;
  for (const item of incoming) {
    const existingIdx = indexMap.get(item.id);
    if (existingIdx !== undefined) {
      target[existingIdx] = {
        ...target[existingIdx],
        ...item,
        createdAt: (target[existingIdx] as { createdAt?: unknown }).createdAt ?? (item as { createdAt?: unknown }).createdAt,
      };
      updated++;
    } else {
      target.push(item);
      indexMap.set(item.id, target.length - 1);
      added++;
    }
  }
  return { added, updated };
}

function applySeedCurriculumToState(state: PortalDbState, authorUid = 'system_admin') {
  const bundle = buildSeedCurriculum(authorUid);
  upsertById(state.programs, bundle.programs);
  upsertById(state.modules, bundle.modules);
  upsertById(state.lessons, bundle.lessons);
  upsertById(state.resources, bundle.resources);
  upsertById(state.assignments, bundle.assignments);
  upsertById(state.assignmentFiles, bundle.assignmentFiles);
  upsertById(state.projects, bundle.projects);
  upsertById(state.quizzes, bundle.quizzes);
  upsertById(state.quizQuestions, bundle.quizQuestions);
  upsertById(state.announcements, bundle.announcements);

  state.meta.version = CURRENT_SEED_VERSION;
  state.meta.curriculumSeeded = true;
  state.meta.seededAt = nowIso();
  return bundle;
}

function readFileDbState(): PortalDbState | null {
  if (!fs.existsSync(DB_FILE)) return null;
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PortalDbState>;
    return {
      ...emptyDbState(),
      ...parsed,
      meta: {
        version: typeof parsed.meta?.version === 'number' ? parsed.meta.version : 1,
        curriculumSeeded: Boolean(parsed.meta?.curriculumSeeded),
        seededAt: parsed.meta?.seededAt,
      },
    };
  } catch {
    return null;
  }
}

function getDb(): PortalDbState {
  if (cachedDb) return cachedDb;

  const state = readFileDbState() ?? emptyDbState();
  const needsSeed =
    !state.meta.curriculumSeeded ||
    state.meta.version < CURRENT_SEED_VERSION ||
    state.programs.length === 0 ||
    state.modules.length === 0;

  if (needsSeed) {
    applySeedCurriculumToState(state, 'system_admin');
  }
  const promotedLegacy = promoteLegacyAdminIfNeeded(state);
  if (needsSeed || promotedLegacy) {
    persistDbToFile(state);
  }
  cachedDb = state;
  return cachedDb;
}

export async function initializePortalStore(): Promise<void> {
  if (isPostgresConfigured()) {
    try {
      await initializePostgresSchema();
      postgresActive = true;

      const envSecret = process.env.SESSION_SECRET?.trim();
      if (envSecret && envSecret.length >= 16) {
        activeSessionSecret = envSecret;
      } else {
        activeSessionSecret = await getOrCreatePostgresSessionSecret();
      }

      const pgState = await loadPortalStateFromPostgres();
      const initialState = pgState ?? readFileDbState() ?? emptyDbState();
      const needsSeed =
        !initialState.meta.curriculumSeeded ||
        initialState.meta.version < CURRENT_SEED_VERSION ||
        initialState.programs.length === 0 ||
        initialState.modules.length === 0;

      if (needsSeed) {
        applySeedCurriculumToState(initialState, 'system_admin');
      }
      const promotedLegacy = promoteLegacyAdminIfNeeded(initialState);

      cachedDb = initialState;
      if (!pgState || needsSeed || promotedLegacy) {
        await persistDb(initialState);
      }
      return;
    } catch (err) {
      postgresActive = false;
      await closePostgresPool().catch(() => {});
      if (process.env.POSTGRES_REQUIRED === 'true') {
        throw err;
      }
      console.warn(
        'PostgreSQL unavailable during startup; falling back to local file storage:',
        err instanceof Error ? err.message : err
      );
    }
  }

  postgresActive = false;
  getDb();
}

export function getStorageMode(): 'postgres' | 'file' {
  return postgresActive ? 'postgres' : 'file';
}

export async function getStoreHealth(): Promise<{ ok: boolean; storage: 'postgres' | 'file' }> {
  const storage = getStorageMode();
  if (storage === 'postgres') {
    const ok = await checkPostgresHealth();
    return { ok, storage };
  }
  return { ok: true, storage };
}

export async function shutdownPortalStore(): Promise<void> {
  if (postgresActive) {
    await closePostgresPool();
  }
}

function preferV2Records<T extends { id: string }>(
  items: T[],
  isV2: (id: string) => boolean,
  isDeprecatedV1: (id: string) => boolean
): T[] {
  if (!items.some((item) => isV2(item.id))) return items;
  return items.filter((item) => !isDeprecatedV1(item.id));
}

export function computeLeaderboardScore(
  entry: Pick<LeaderboardEntry, 'completedLessons' | 'totalAssignmentMarks'>
): number {
  return Math.round(entry.completedLessons * 10 + entry.totalAssignmentMarks);
}

function recalculateLeaderboardEntry(state: PortalDbState, studentUid: string): void {
  const profile = state.profiles.find((p) => p.uid === studentUid);
  if (!profile || profile.role !== 'student') return;

  const publishedLessonIds = new Set(
    state.lessons.filter((l) => l.isPublished).map((l) => l.id)
  );
  const completedLessons = Math.min(
    1000,
    state.lessonProgress.filter(
      (lp) => lp.studentUid === studentUid && lp.completed && publishedLessonIds.has(lp.lessonId)
    ).length
  );

  const asgnEvals = state.evaluations.filter(
    (e) => e.studentUid === studentUid && e.targetType === 'assignment'
  );
  const evaluatedAssignments = Math.min(500, asgnEvals.length);
  const totalAssignmentMarks = Math.min(
    100000,
    Math.round(asgnEvals.reduce((acc, e) => acc + (Number(e.marks) || 0), 0))
  );
  const avgAssignmentScore =
    asgnEvals.length > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              asgnEvals.reduce(
                (acc, e) => acc + (e.maxMarks > 0 ? (e.marks / e.maxMarks) * 100 : 0),
                0
              ) / asgnEvals.length
            )
          )
        )
      : 0;

  const entry: LeaderboardEntry = {
    id: studentUid,
    studentUid,
    displayName: normalizeBoundedString(profile.fullName, 2, 120, 'Intern Candidate'),
    completedLessons,
    evaluatedAssignments,
    totalAssignmentMarks,
    avgAssignmentScore,
    isActive: profile.internshipStatus !== 'Suspended',
    updatedAt: nowIso(),
  };

  const idx = state.leaderboard.findIndex((l) => l.studentUid === studentUid);
  if (idx >= 0) {
    state.leaderboard[idx] = entry;
  } else {
    state.leaderboard.push(entry);
  }
}

// --- Auth & Admin Setup ---

function promoteLegacyAdminIfNeeded(db: PortalDbState): boolean {
  const hasRealSuperAdmin = db.users.some((u) => u.role === 'super_admin' && !u.isDemo);
  if (hasRealSuperAdmin) return false;
  const legacyAdmin = db.users.find(
    (u) => u.role === 'admin' && !u.isDemo && !u.uid.startsWith('faculty_')
  );
  if (!legacyAdmin) return false;
  legacyAdmin.role = 'super_admin';
  const prof = db.profiles.find((p) => p.uid === legacyAdmin.uid);
  if (prof) {
    prof.role = 'super_admin';
    if (!prof.degree || prof.degree === 'Program Director') {
      prof.degree = 'Super Administrator';
    }
    prof.updatedAt = nowIso();
  }
  return true;
}

export function getAuthSetupStatus(): {
  adminClaimed: boolean;
  envAdminConfigured: boolean;
  demoAdminEnabled: boolean;
} {
  const db = getDb();
  const adminClaimed = db.users.some((u) => isStaffRole(u.role) && !u.isDemo);
  const envAdminConfigured = Boolean(
    process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 6
  );
  const demoDisabled = process.env.DISABLE_DEMO_LOGIN === 'true';
  return {
    adminClaimed,
    envAdminConfigured,
    demoAdminEnabled: !demoDisabled,
  };
}

export async function setupFirstAdmin(params: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ token: string; user: { uid: string; email: string; role: UserRole }; profile: UserProfile }> {
  const db = getDb();
  if (db.users.some((u) => isStaffRole(u.role) && !u.isDemo)) {
    throw Object.assign(new Error('Super Admin account has already been configured. Please sign in.'), {
      statusCode: 403,
    });
  }
  if (process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim().length >= 6) {
    throw Object.assign(
      new Error('Administrator access is managed by environment passcode. Use Staff Login to sign in.'),
      { statusCode: 403 }
    );
  }

  const email = normalizeEmail(params.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Please provide a valid administrator email address.'), {
      statusCode: 400,
    });
  }
  if (typeof params.password !== 'string' || params.password.length < 8) {
    throw Object.assign(new Error('Super Admin password must be at least 8 characters long.'), {
      statusCode: 400,
    });
  }
  if (db.users.some((u) => u.email === email)) {
    throw Object.assign(new Error('This email is already registered as a student account.'), {
      statusCode: 409,
    });
  }

  const uid = makeSafeId('superadmin');
  const now = nowIso();
  const fullName = normalizeBoundedString(params.fullName, 2, 120, 'Super Administrator');

  const user: StoredUser = {
    uid,
    email,
    role: 'super_admin',
    passwordHash: hashPassword(params.password),
    createdAt: now,
  };
  const profile: UserProfile = {
    id: uid,
    uid,
    fullName,
    email,
    phoneNumber: 'Not provided',
    collegeName: 'DataCraft Analytics Academy',
    degree: 'Super Administrator',
    graduationYear: 2026,
    role: 'super_admin',
    internshipStatus: 'Active',
    programId: DEFAULT_PROGRAM_ID,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(user);
  db.profiles.push(profile);
  await persistDb(db);

  const token = signSessionToken(user);
  return {
    token,
    user: { uid: user.uid, email: user.email, role: user.role },
    profile,
  };
}

export async function registerStudentAccount(params: {
  fullName: string;
  email: string;
  phoneNumber: string;
  collegeName: string;
  degree: string;
  graduationYear: number;
  password: string;
}): Promise<{ token: string; user: { uid: string; email: string; role: UserRole }; profile: UserProfile }> {
  const db = getDb();
  const email = normalizeEmail(params.email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Please enter a valid email address.'), { statusCode: 400 });
  }
  if (typeof params.password !== 'string' || params.password.length < 6) {
    throw Object.assign(new Error('Password must be at least 6 characters long.'), {
      statusCode: 400,
    });
  }
  if (db.users.some((u) => u.email === email)) {
    throw Object.assign(new Error('An account with this email already exists. Please sign in instead.'), {
      statusCode: 409,
    });
  }

  const uid = makeSafeId('stu');
  const now = nowIso();
  const rawYear = Number(params.graduationYear);
  const graduationYear =
    Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2040 ? Math.round(rawYear) : 2026;

  const user: StoredUser = {
    uid,
    email,
    role: 'student',
    passwordHash: hashPassword(params.password),
    createdAt: now,
  };
  const profile: UserProfile = {
    id: uid,
    uid,
    fullName: normalizeBoundedString(params.fullName, 2, 120, 'Intern Candidate'),
    email,
    phoneNumber: normalizeBoundedString(params.phoneNumber, 5, 30, 'Not provided'),
    collegeName: normalizeBoundedString(params.collegeName, 2, 160, 'Partner University'),
    degree: normalizeBoundedString(params.degree, 2, 120, 'B.Tech / B.Sc'),
    graduationYear,
    role: 'student',
    internshipStatus: 'Active',
    programId: DEFAULT_PROGRAM_ID,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(user);
  db.profiles.push(profile);
  recalculateLeaderboardEntry(db, uid);
  await persistDb(db);

  const token = signSessionToken(user);
  return {
    token,
    user: { uid: user.uid, email: user.email, role: user.role },
    profile,
  };
}

export async function loginWithCredentials(params: {
  email: string;
  password: string;
  expectedRole?: UserRole | 'staff';
}): Promise<{ token: string; user: { uid: string; email: string; role: UserRole }; profile: UserProfile }> {
  const db = getDb();
  const migrated = promoteLegacyAdminIfNeeded(db);
  if (migrated) {
    await persistDb(db);
  }
  const email = normalizeEmail(params.email);
  const password = typeof params.password === 'string' ? params.password : '';
  if (!email || !password) {
    throw Object.assign(new Error('Email and password are required.'), { statusCode: 400 });
  }

  // Optional environment-configured Super Admin login
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  const envAdminEmail = process.env.ADMIN_EMAIL ? normalizeEmail(process.env.ADMIN_EMAIL) : '';
  const expectsStaff =
    params.expectedRole === 'admin' ||
    params.expectedRole === 'super_admin' ||
    params.expectedRole === 'staff';

  if (
    expectsStaff &&
    envPasscode &&
    envPasscode.length >= 6 &&
    timingSafeStringEqual(password, envPasscode) &&
    (!envAdminEmail || email === envAdminEmail)
  ) {
    let user = db.users.find((u) => u.email === email);
    if (user && !isStaffRole(user.role)) {
      throw Object.assign(new Error('This email belongs to a student account.'), {
        statusCode: 403,
      });
    }
    if (!user) {
      const uid = makeSafeId('superadmin');
      const now = nowIso();
      user = {
        uid,
        email,
        role: 'super_admin',
        passwordHash: hashPassword(envPasscode),
        createdAt: now,
      };
      const profile: UserProfile = {
        id: uid,
        uid,
        fullName: 'Super Administrator',
        email,
        phoneNumber: 'Not provided',
        collegeName: 'DataCraft Analytics Academy',
        degree: 'Super Administrator',
        graduationYear: 2026,
        role: 'super_admin',
        internshipStatus: 'Active',
        programId: DEFAULT_PROGRAM_ID,
        createdAt: now,
        updatedAt: now,
      };
      db.users.push(user);
      db.profiles.push(profile);
      await persistDb(db);
    }
    const profile = db.profiles.find((p) => p.uid === user!.uid);
    if (!profile) {
      throw Object.assign(new Error('Administrator profile missing.'), { statusCode: 500 });
    }
    if (profile.internshipStatus === 'Suspended') {
      throw Object.assign(
        new Error('This account has been suspended. Contact a Super Admin.'),
        { statusCode: 403 }
      );
    }
    return {
      token: signSessionToken(user),
      user: { uid: user.uid, email: user.email, role: user.role },
      profile,
    };
  }

  const user = db.users.find((u) => u.email === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw Object.assign(new Error('Invalid email or password.'), { statusCode: 401 });
  }

  if (params.expectedRole) {
    if (params.expectedRole === 'student' && user.role !== 'student') {
      throw Object.assign(
        new Error('This account is a Faculty / Admin account. Please use the Faculty / Admin tab.'),
        { statusCode: 403 }
      );
    }
    if (
      (params.expectedRole === 'staff' || params.expectedRole === 'admin') &&
      !isStaffRole(user.role)
    ) {
      throw Object.assign(
        new Error('This account does not have Faculty or Super Admin privileges. Please use Student Sign In.'),
        { statusCode: 403 }
      );
    }
    if (params.expectedRole === 'super_admin' && user.role !== 'super_admin') {
      throw Object.assign(
        new Error('This account does not have Super Admin privileges.'),
        { statusCode: 403 }
      );
    }
  }

  const profile = db.profiles.find((p) => p.uid === user.uid);
  if (!profile) {
    throw Object.assign(new Error('Account profile not found.'), { statusCode: 404 });
  }
  if (isStaffRole(user.role) && profile.internshipStatus === 'Suspended') {
    throw Object.assign(
      new Error('This faculty/admin account is suspended. Please contact a Super Admin.'),
      { statusCode: 403 }
    );
  }

  return {
    token: signSessionToken(user),
    user: { uid: user.uid, email: user.email, role: user.role },
    profile,
  };
}

function ensureDemoStudentAccount(db: PortalDbState): { user: StoredUser; profile: UserProfile; changed: boolean } {
  const demoUid = 'demo_student_01';
  const demoEmail = 'demo.student@datacraft.academy';
  const now = nowIso();
  let changed = false;

  let user = db.users.find((u) => u.uid === demoUid);
  if (!user) {
    user = {
      uid: demoUid,
      email: demoEmail,
      role: 'student',
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      isDemo: true,
      createdAt: now,
    };
    db.users.push(user);
    changed = true;
  }

  let profile = db.profiles.find((p) => p.uid === demoUid);
  if (!profile) {
    profile = {
      id: demoUid,
      uid: demoUid,
      fullName: 'Aarav Sharma (Demo)',
      email: demoEmail,
      phoneNumber: '+91 98765 01010',
      collegeName: 'Pune Institute of Technology',
      degree: 'B.Tech Data Science',
      graduationYear: 2026,
      role: 'student',
      internshipStatus: 'Active',
      programId: DEFAULT_PROGRAM_ID,
      createdAt: now,
      updatedAt: now,
    };
    db.profiles.push(profile);
    changed = true;
  }

  // Seed initial sample lesson progress once so dashboards render realistic preview metrics
  const hasAnyDemoProgress = db.lessonProgress.some((lp) => lp.studentUid === demoUid);
  if (!hasAnyDemoProgress) {
    const samplePrefixes = ['excel_mod_', 'sql_mod_', 'stats_mod_', 'pbi_mod_'];
    for (const prefix of samplePrefixes) {
      const sampleLesson = db.lessons.find(
        (l) => l.isPublished && l.moduleId.startsWith(prefix)
      );
      if (sampleLesson) {
        db.lessonProgress.push({
          id: `${demoUid}_${sampleLesson.id}`,
          studentUid: demoUid,
          lessonId: sampleLesson.id,
          moduleId: sampleLesson.moduleId,
          completed: true,
          completedAt: now,
          updatedAt: now,
        });
      }
    }
    recalculateLeaderboardEntry(db, demoUid);
    changed = true;
  }

  return { user, profile, changed };
}

function ensureDemoAdminAccount(db: PortalDbState): {
  user: StoredUser;
  profile: UserProfile;
  changed: boolean;
} {
  const adminUid = 'demo_admin_01';
  const adminEmail = 'demo.faculty@datacraft.academy';
  const now = nowIso();
  let changed = false;

  let adminUser = db.users.find((u) => u.uid === adminUid);
  if (!adminUser) {
    adminUser = {
      uid: adminUid,
      email: adminEmail,
      role: 'admin',
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      isDemo: true,
      createdAt: now,
    };
    db.users.push(adminUser);
    changed = true;
  }

  let adminProfile = db.profiles.find((p) => p.uid === adminUid);
  if (!adminProfile) {
    adminProfile = {
      id: adminUid,
      uid: adminUid,
      fullName: 'Analytics Faculty (Demo)',
      email: adminEmail,
      phoneNumber: 'Not provided',
      collegeName: 'DataCraft Analytics Academy',
      degree: 'Lead Analytics Faculty',
      graduationYear: 2026,
      role: 'admin',
      internshipStatus: 'Active',
      programId: DEFAULT_PROGRAM_ID,
      createdAt: now,
      updatedAt: now,
    };
    db.profiles.push(adminProfile);
    changed = true;
  }

  return { user: adminUser, profile: adminProfile, changed };
}

function ensureDemoSuperAdminAccount(db: PortalDbState): {
  user: StoredUser;
  profile: UserProfile;
  changed: boolean;
} {
  const superUid = 'demo_super_admin_01';
  const superEmail = 'demo.superadmin@datacraft.academy';
  const now = nowIso();
  let changed = false;

  let superUser = db.users.find((u) => u.uid === superUid);
  if (!superUser) {
    superUser = {
      uid: superUid,
      email: superEmail,
      role: 'super_admin',
      passwordHash: hashPassword(crypto.randomBytes(24).toString('hex')),
      isDemo: true,
      createdAt: now,
    };
    db.users.push(superUser);
    changed = true;
  }

  let superProfile = db.profiles.find((p) => p.uid === superUid);
  if (!superProfile) {
    superProfile = {
      id: superUid,
      uid: superUid,
      fullName: 'Program Director (Super Admin)',
      email: superEmail,
      phoneNumber: 'Not provided',
      collegeName: 'DataCraft Analytics Academy',
      degree: 'Super Administrator',
      graduationYear: 2026,
      role: 'super_admin',
      internshipStatus: 'Active',
      programId: DEFAULT_PROGRAM_ID,
      createdAt: now,
      updatedAt: now,
    };
    db.profiles.push(superProfile);
    changed = true;
  }

  return { user: superUser, profile: superProfile, changed };
}

export async function loginAsDemoRole(role: UserRole): Promise<{
  token: string;
  user: { uid: string; email: string; role: UserRole };
  profile: UserProfile;
}> {
  if (role !== 'student' && role !== 'admin' && role !== 'super_admin') {
    throw Object.assign(new Error('Invalid demo role requested.'), { statusCode: 400 });
  }

  if (process.env.DISABLE_DEMO_LOGIN === 'true') {
    throw Object.assign(new Error('Demo sign-in is disabled in this environment.'), {
      statusCode: 403,
    });
  }

  const db = getDb();
  const demoStudent = ensureDemoStudentAccount(db);

  if (role === 'student') {
    if (demoStudent.changed) {
      await persistDb(db);
    }
    return {
      token: signSessionToken(demoStudent.user),
      user: {
        uid: demoStudent.user.uid,
        email: demoStudent.user.email,
        role: demoStudent.user.role,
      },
      profile: demoStudent.profile,
    };
  }

  if (role === 'super_admin') {
    const demoSuper = ensureDemoSuperAdminAccount(db);
    if (demoStudent.changed || demoSuper.changed) {
      await persistDb(db);
    }
    return {
      token: signSessionToken(demoSuper.user),
      user: {
        uid: demoSuper.user.uid,
        email: demoSuper.user.email,
        role: demoSuper.user.role,
      },
      profile: demoSuper.profile,
    };
  }

  const demoAdmin = ensureDemoAdminAccount(db);
  if (demoStudent.changed || demoAdmin.changed) {
    await persistDb(db);
  }

  return {
    token: signSessionToken(demoAdmin.user),
    user: { uid: demoAdmin.user.uid, email: demoAdmin.user.email, role: demoAdmin.user.role },
    profile: demoAdmin.profile,
  };
}

export function getUserProfileByUid(uid: string): UserProfile | null {
  const db = getDb();
  return db.profiles.find((p) => p.uid === uid) || null;
}

export async function updateStudentProfile(
  uid: string,
  updates: {
    fullName: string;
    phoneNumber: string;
    collegeName: string;
    degree: string;
    graduationYear: number;
  }
): Promise<UserProfile> {
  const db = getDb();
  const idx = db.profiles.findIndex((p) => p.uid === uid);
  if (idx < 0) {
    throw Object.assign(new Error('Profile not found.'), { statusCode: 404 });
  }
  const rawYear = Number(updates.graduationYear);
  const graduationYear =
    Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2040 ? Math.round(rawYear) : 2026;
  const cleanName = normalizeBoundedString(updates.fullName, 2, 120, 'Intern Candidate');

  db.profiles[idx] = {
    ...db.profiles[idx],
    fullName: cleanName,
    phoneNumber: normalizeBoundedString(updates.phoneNumber, 5, 30, 'Not provided'),
    collegeName: normalizeBoundedString(updates.collegeName, 2, 160, 'Partner University'),
    degree: normalizeBoundedString(updates.degree, 2, 120, 'B.Tech / B.Sc'),
    graduationYear,
    updatedAt: nowIso(),
  };

  const lbIdx = db.leaderboard.findIndex((l) => l.studentUid === uid);
  if (lbIdx >= 0) {
    db.leaderboard[lbIdx] = {
      ...db.leaderboard[lbIdx],
      displayName: cleanName,
      updatedAt: nowIso(),
    };
  }
  await persistDb(db);
  return db.profiles[idx];
}

// --- Portal Scoped Queries ---

export function getBootstrapData(uid: string, isAdmin: boolean) {
  const db = getDb();

  const programs = preferV2Records(
    isAdmin ? [...db.programs] : db.programs.filter((p) => p.isActive),
    (id) => id === 'prog_data_analyst_v2',
    (id) => id === 'prog_data_analyst_2026'
  );

  const modules = preferV2Records(
    isAdmin ? [...db.modules] : db.modules.filter((m) => m.isPublished),
    (id) => id.startsWith('mod_m'),
    (id) => id.startsWith('mod_week_')
  ).sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber);

  const lessons = preferV2Records(
    isAdmin ? [...db.lessons] : db.lessons.filter((l) => l.isPublished),
    (id) => id.startsWith('les_m'),
    (id) => id.startsWith('les_w')
  ).sort((a, b) => a.weekNumber - b.weekNumber || a.orderIndex - b.orderIndex);

  const resources = preferV2Records(
    isAdmin ? [...db.resources] : db.resources.filter((r) => r.isPublished),
    (id) => id.startsWith('res_m'),
    (id) => id.startsWith('res_w')
  );

  const lessonProgress = isAdmin
    ? [...db.lessonProgress]
    : db.lessonProgress.filter((lp) => lp.studentUid === uid);

  const lessonNotes = db.lessonNotes.filter((ln) => ln.studentUid === uid);

  const assignments = preferV2Records(
    isAdmin
      ? [...db.assignments]
      : db.assignments.filter(
          (a) =>
            a.isPublished &&
            (a.assignedToAll || a.assignedStudentUids.includes(uid))
        ),
    (id) => id.startsWith('asgn_v2_'),
    (id) => /^asgn_0\d_/.test(id)
  ).sort((a, b) => a.weekNumber - b.weekNumber);

  const assignmentFiles = preferV2Records(
    isAdmin ? [...db.assignmentFiles] : db.assignmentFiles.filter((af) => af.isPublished),
    (id) => id.startsWith('asgn_v2_'),
    (id) => /^asgn_0\d_/.test(id)
  );

  const assignmentSubmissions = isAdmin
    ? [...db.assignmentSubmissions]
    : db.assignmentSubmissions.filter((s) => s.studentUid === uid);

  const evaluations = isAdmin
    ? [...db.evaluations]
    : db.evaluations.filter((e) => e.studentUid === uid);

  const projects = preferV2Records(
    isAdmin ? [...db.projects] : db.projects.filter((p) => p.isPublished),
    (id) => id.startsWith('proj_v2_'),
    (id) => /^proj_0[1-3]_/.test(id)
  ).sort((a, b) => a.id.localeCompare(b.id));

  const projectSubmissions = isAdmin
    ? [...db.projectSubmissions]
    : db.projectSubmissions.filter((s) => s.studentUid === uid);

  const quizzes = preferV2Records(
    isAdmin ? [...db.quizzes] : db.quizzes.filter((q) => q.isPublished),
    (id) => id.startsWith('quiz_v2_'),
    (id) => /^quiz_0[1-3]_/.test(id)
  ).sort((a, b) => a.weekNumber - b.weekNumber);

  const quizQuestions = preferV2Records(
    isAdmin ? [...db.quizQuestions] : db.quizQuestions.filter((qq) => qq.isPublished),
    (id) => id.startsWith('qq_v2_'),
    (id) => /^q_0[1-3]_/.test(id)
  ).sort((a, b) => a.orderIndex - b.orderIndex);

  const quizAttempts = isAdmin
    ? [...db.quizAttempts]
    : db.quizAttempts.filter((qa) => qa.studentUid === uid);

  const announcements = preferV2Records(
    isAdmin ? [...db.announcements] : db.announcements.filter((a) => a.isPublished),
    (id) => id.startsWith('ann_v2_'),
    (id) => /^ann_0[1-3]_/.test(id)
  );

  const certificates = isAdmin
    ? [...db.certificates]
    : db.certificates.filter((c) => c.studentUid === uid);

  const students = isAdmin ? db.profiles.filter((p) => p.role === 'student') : [];
  const staffProfiles: StaffProfileSummary[] = isAdmin
    ? db.profiles
        .filter((p) => isStaffRole(p.role))
        .map((p) => ({
          uid: p.uid,
          fullName: p.fullName,
          email: p.email,
          role: (p.role === 'super_admin' ? 'super_admin' : 'admin') as 'admin' | 'super_admin',
          degree: p.degree || (p.role === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'),
          internshipStatus: p.internshipStatus || 'Active',
        }))
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
    : [];

  const leaderboard = (isAdmin
    ? [...db.leaderboard]
    : db.leaderboard.filter((e) => e.isActive !== false)
  ).sort((a, b) => {
    const scoreDiff = computeLeaderboardScore(b) - computeLeaderboardScore(a);
    if (scoreDiff !== 0) return scoreDiff;
    if (b.avgAssignmentScore !== a.avgAssignmentScore) {
      return b.avgAssignmentScore - a.avgAssignmentScore;
    }
    if (b.completedLessons !== a.completedLessons) {
      return b.completedLessons - a.completedLessons;
    }
    return a.displayName.localeCompare(b.displayName);
  });

  return {
    programs,
    modules,
    lessons,
    resources,
    lessonProgress,
    lessonNotes,
    assignments,
    assignmentFiles,
    assignmentSubmissions,
    evaluations,
    projects,
    projectSubmissions,
    quizzes,
    quizQuestions,
    quizAttempts,
    announcements,
    certificates,
    students,
    staffProfiles,
    leaderboard,
  };
}

// --- Student Actions ---

export async function toggleLessonCompletion(params: {
  studentUid: string;
  lessonId: string;
  moduleId: string;
  completed: boolean;
}): Promise<LessonProgress> {
  const db = getDb();
  const lesson = db.lessons.find((l) => l.id === params.lessonId && l.isPublished);
  if (!lesson) {
    throw Object.assign(new Error('Lesson not found.'), { statusCode: 404 });
  }
  const id = `${params.studentUid}_${lesson.id}`;
  const now = nowIso();
  const existingIdx = db.lessonProgress.findIndex((lp) => lp.id === id);

  let record: LessonProgress;
  if (existingIdx >= 0) {
    record = {
      ...db.lessonProgress[existingIdx],
      completed: Boolean(params.completed),
      completedAt: params.completed ? now : db.lessonProgress[existingIdx].completedAt,
      updatedAt: now,
    };
    db.lessonProgress[existingIdx] = record;
  } else {
    record = {
      id,
      studentUid: params.studentUid,
      lessonId: lesson.id,
      moduleId: lesson.moduleId,
      completed: Boolean(params.completed),
      completedAt: params.completed ? now : undefined,
      updatedAt: now,
    };
    db.lessonProgress.push(record);
  }

  recalculateLeaderboardEntry(db, params.studentUid);
  await persistDb(db);
  return record;
}

export async function saveLessonNote(params: {
  studentUid: string;
  lessonId: string;
  moduleId: string;
  title?: string;
  contentHtml: string;
}): Promise<{ lessonNote: LessonNote | null; deleted: boolean }> {
  const db = getDb();
  const lesson = db.lessons.find((l) => l.id === params.lessonId && l.isPublished);
  if (!lesson) {
    throw Object.assign(new Error('Lesson not found.'), { statusCode: 404 });
  }

  const sanitized = sanitizeRichTextHtml(params.contentHtml, 30000);
  const id = `${params.studentUid}_${lesson.id}`;
  const existingIdx = db.lessonNotes.findIndex(
    (ln) => ln.id === id && ln.studentUid === params.studentUid
  );

  if (!sanitized.plainText) {
    if (existingIdx >= 0) {
      db.lessonNotes.splice(existingIdx, 1);
      await persistDb(db);
    }
    return { lessonNote: null, deleted: true };
  }

  const now = nowIso();
  const cleanTitle = normalizeBoundedString(
    params.title ?? lesson.title,
    1,
    180,
    lesson.title
  );

  const record: LessonNote = {
    id,
    studentUid: params.studentUid,
    lessonId: lesson.id,
    moduleId: lesson.moduleId || params.moduleId,
    title: cleanTitle,
    contentHtml: sanitized.html,
    plainText: sanitized.plainText,
    createdAt: existingIdx >= 0 ? db.lessonNotes[existingIdx].createdAt || now : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    db.lessonNotes[existingIdx] = record;
  } else {
    db.lessonNotes.push(record);
  }

  await persistDb(db);
  return { lessonNote: record, deleted: false };
}

export async function deleteLessonNote(params: {
  studentUid: string;
  lessonId: string;
}): Promise<boolean> {
  const db = getDb();
  const id = `${params.studentUid}_${params.lessonId}`;
  const beforeLen = db.lessonNotes.length;
  db.lessonNotes = db.lessonNotes.filter(
    (ln) => !(ln.id === id && ln.studentUid === params.studentUid)
  );
  if (db.lessonNotes.length !== beforeLen) {
    await persistDb(db);
    return true;
  }
  return false;
}

export async function syncOwnLeaderboard(studentUid: string): Promise<LeaderboardEntry[]> {
  const db = getDb();
  recalculateLeaderboardEntry(db, studentUid);
  await persistDb(db);
  return getBootstrapData(studentUid, false).leaderboard;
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
}): Promise<AssignmentSubmission> {
  const db = getDb();
  const assignment = db.assignments.find((a) => a.id === params.assignmentId && a.isPublished);
  if (!assignment) {
    throw Object.assign(new Error('Assignment not found.'), { statusCode: 404 });
  }
  if (!assignment.submissionsEnabled) {
    throw Object.assign(new Error('Submissions are currently closed for this assignment.'), {
      statusCode: 403,
    });
  }
  if (!assignment.assignedToAll && !assignment.assignedStudentUids.includes(params.studentUid)) {
    throw Object.assign(new Error('You are not assigned to this assignment.'), { statusCode: 403 });
  }

  const safeStatus = params.status === 'In Progress' ? 'In Progress' : 'Submitted';
  const id = `${assignment.id}_${params.studentUid}`;
  const now = nowIso();
  const existingIdx = db.assignmentSubmissions.findIndex((s) => s.id === id);
  const existingSub = existingIdx >= 0 ? db.assignmentSubmissions[existingIdx] : undefined;

  const priorHistory: AssignmentSubmissionEvent[] = existingSub
    ? Array.isArray(existingSub.submissionHistory) && existingSub.submissionHistory.length > 0
      ? [...existingSub.submissionHistory]
      : [
          {
            id: makeSafeId('hist'),
            status: existingSub.status,
            fileName: existingSub.fileName || '',
            fileUrl: existingSub.fileUrl || '',
            fileType: existingSub.fileType || '',
            fileSize: Number(existingSub.fileSize) || 0,
            notes: existingSub.notes || '',
            timestamp: String(existingSub.updatedAt || existingSub.submittedAt || now),
            eventType: existingSub.status === 'In Progress' ? 'draft' : 'submitted',
            actorUid: existingSub.studentUid,
          },
        ]
    : [];

  const cleanFileName = normalizeBoundedString(params.fileName, 0, 200, '');
  const safeFileUrl = sanitizeSafeUrl(params.fileUrl);
  const cleanFileType = normalizeBoundedString(params.fileType, 0, 80, '');
  const cleanFileSize = Math.max(0, Number(params.fileSize) || 0);
  const cleanNotes = normalizeBoundedString(params.notes, 0, 2000, '');

  const newEvent: AssignmentSubmissionEvent = {
    id: makeSafeId('hist'),
    status: safeStatus,
    fileName: cleanFileName,
    fileUrl: safeFileUrl,
    fileType: cleanFileType,
    fileSize: cleanFileSize,
    notes: cleanNotes,
    timestamp: now,
    eventType: safeStatus === 'In Progress' ? 'draft' : 'submitted',
    actorUid: params.studentUid,
  };

  const record: AssignmentSubmission = {
    id,
    assignmentId: assignment.id,
    studentUid: params.studentUid,
    studentName: normalizeBoundedString(params.studentName, 2, 120, 'Intern Candidate'),
    status: safeStatus,
    fileName: cleanFileName,
    fileUrl: safeFileUrl,
    fileType: cleanFileType,
    fileSize: cleanFileSize,
    notes: cleanNotes,
    submittedAt: existingSub?.submittedAt || (safeStatus === 'Submitted' ? now : now),
    completedAt:
      safeStatus === 'Submitted'
        ? now
        : existingSub?.completedAt,
    updatedAt: now,
    submissionHistory: [...priorHistory, newEvent].slice(-50),
  };

  if (existingIdx >= 0) {
    db.assignmentSubmissions[existingIdx] = record;
  } else {
    db.assignmentSubmissions.push(record);
  }
  await persistDb(db);
  return record;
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
}): Promise<ProjectSubmission> {
  const db = getDb();
  const project = db.projects.find((p) => p.id === params.projectId && p.isPublished);
  if (!project) {
    throw Object.assign(new Error('Project not found.'), { statusCode: 404 });
  }

  const id = `${project.id}_${params.studentUid}`;
  const now = nowIso();
  const existingIdx = db.projectSubmissions.findIndex((s) => s.id === id);

  const record: ProjectSubmission = {
    id,
    projectId: project.id,
    studentUid: params.studentUid,
    studentName: normalizeBoundedString(params.studentName, 2, 120, 'Intern Candidate'),
    status: 'Submitted',
    fileName: normalizeBoundedString(params.fileName, 0, 200, ''),
    fileUrl: sanitizeSafeUrl(params.fileUrl),
    fileType: normalizeBoundedString(params.fileType, 0, 80, ''),
    repoOrDashboardUrl: sanitizeSafeUrl(params.repoOrDashboardUrl),
    notes: normalizeBoundedString(params.notes, 0, 2000, ''),
    submittedAt: existingIdx >= 0 ? db.projectSubmissions[existingIdx].submittedAt || now : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    db.projectSubmissions[existingIdx] = record;
  } else {
    db.projectSubmissions.push(record);
  }
  await persistDb(db);
  return record;
}

export async function submitQuizAttempt(params: {
  quizId: string;
  studentUid: string;
  studentName: string;
  answers: number[];
  timeSpentSeconds: number;
}): Promise<QuizAttempt> {
  const db = getDb();
  const quiz = db.quizzes.find((q) => q.id === params.quizId && q.isPublished);
  if (!quiz) {
    throw Object.assign(new Error('Quiz not found.'), { statusCode: 404 });
  }

  const questions = db.quizQuestions
    .filter((qq) => qq.quizId === quiz.id && qq.isPublished)
    .sort((a, b) => a.orderIndex - b.orderIndex);

  const answers = Array.isArray(params.answers)
    ? params.answers.slice(0, 100).map((a) => (Number.isInteger(a) ? a : -1))
    : [];

  // Recompute score authoritatively on server
  let score = 0;
  let totalPoints = 0;
  questions.forEach((q, idx) => {
    const pts = Math.max(0, Number(q.points) || 10);
    totalPoints += pts;
    if (answers[idx] === q.correctIndex) {
      score += pts;
    }
  });
  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  const passed = percentage >= (quiz.passingPercentage || 70);

  const attempt: QuizAttempt = {
    id: makeSafeId('qa'),
    quizId: quiz.id,
    quizTitle: quiz.title.slice(0, 180),
    studentUid: params.studentUid,
    studentName: normalizeBoundedString(params.studentName, 2, 120, 'Intern Candidate'),
    answers,
    score,
    totalPoints,
    percentage,
    passed,
    timeSpentSeconds: Math.max(0, Math.min(36000, Math.round(Number(params.timeSpentSeconds) || 0))),
    completedAt: nowIso(),
  };

  db.quizAttempts.push(attempt);
  await persistDb(db);
  return attempt;
}

// --- Public Certificate Verification ---

export function verifyCertificateById(certificateId: string): Certificate | null {
  const cleanId = certificateId.trim();
  if (!cleanId || !/^[a-zA-Z0-9_\-]+$/.test(cleanId)) return null;
  const db = getDb();
  return db.certificates.find((c) => c.certificateId === cleanId || c.id === cleanId) || null;
}

// --- Admin Actions ---

export async function adminUpdateStudentStatus(
  studentUid: string,
  internshipStatus: UserProfile['internshipStatus']
): Promise<void> {
  const allowed: UserProfile['internshipStatus'][] = ['Active', 'Completed', 'Suspended', 'Pending'];
  if (!allowed.includes(internshipStatus)) {
    throw Object.assign(new Error('Invalid internship status.'), { statusCode: 400 });
  }
  const db = getDb();
  const idx = db.profiles.findIndex((p) => p.uid === studentUid);
  if (idx < 0) {
    throw Object.assign(new Error('Student profile not found.'), { statusCode: 404 });
  }
  db.profiles[idx] = {
    ...db.profiles[idx],
    internshipStatus,
    updatedAt: nowIso(),
  };
  recalculateLeaderboardEntry(db, studentUid);
  await persistDb(db);
}

export async function saveProgram(
  program: Omit<InternshipProgram, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<InternshipProgram> {
  const db = getDb();
  const id = existingId || makeSafeId('prog');
  const now = nowIso();
  const idx = db.programs.findIndex((p) => p.id === id);
  const record: InternshipProgram = {
    id,
    title: normalizeBoundedString(program.title, 1, 160, 'Internship Program'),
    description: normalizeBoundedString(program.description, 0, 2000, ''),
    durationWeeks: Math.max(1, Math.min(104, Number(program.durationWeeks) || 12)),
    organizationName: normalizeBoundedString(program.organizationName, 1, 160, 'DataCraft Analytics Academy'),
    authorizedSignatory: normalizeBoundedString(program.authorizedSignatory, 1, 160, 'Director'),
    isActive: Boolean(program.isActive),
    createdAt: idx >= 0 ? db.programs[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) db.programs[idx] = record;
  else db.programs.push(record);
  await persistDb(db);
  return record;
}

function resolveStaffMember(
  db: PortalDbState,
  facultyUid: unknown
): { uid: string; fullName: string } | null {
  if (typeof facultyUid !== 'string') return null;
  const clean = facultyUid.trim();
  if (!clean) return null;
  const staffProfile = db.profiles.find((p) => p.uid === clean && isStaffRole(p.role));
  if (!staffProfile) {
    throw Object.assign(new Error('Selected faculty member was not found.'), { statusCode: 400 });
  }
  return { uid: staffProfile.uid, fullName: staffProfile.fullName };
}

export async function saveModule(
  mod: Omit<SyllabusModule, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  actor?: { uid: string; role: UserRole }
): Promise<string> {
  const db = getDb();
  const id = existingId || makeSafeId('mod');
  const now = nowIso();
  const idx = db.modules.findIndex((m) => m.id === id);
  const existingMod = idx >= 0 ? db.modules[idx] : undefined;
  const facultyCompleted =
    mod.facultyCompleted !== undefined
      ? Boolean(mod.facultyCompleted)
      : Boolean(existingMod?.facultyCompleted);
  const facultyCompletedAt = facultyCompleted
    ? mod.facultyCompletedAt || existingMod?.facultyCompletedAt || now
    : undefined;

  let assignedFacultyUid = existingMod?.assignedFacultyUid;
  let assignedFacultyName = existingMod?.assignedFacultyName;

  if (mod.assignedFacultyUid !== undefined && (actor?.role === 'super_admin' || !existingMod)) {
    const resolved = resolveStaffMember(db, mod.assignedFacultyUid);
    assignedFacultyUid = resolved?.uid;
    assignedFacultyName = resolved?.fullName;
  } else if (!existingMod && actor?.uid && actor.role === 'admin') {
    const actorProf = db.profiles.find((p) => p.uid === actor.uid);
    if (actorProf) {
      assignedFacultyUid = actorProf.uid;
      assignedFacultyName = actorProf.fullName;
    }
  }

  const record: SyllabusModule = {
    id,
    programId: mod.programId || DEFAULT_PROGRAM_ID,
    weekNumber: Number(mod.weekNumber) || 1,
    title: normalizeBoundedString(mod.title, 1, 180, 'Untitled Module'),
    description: normalizeBoundedString(mod.description, 0, 2500, ''),
    objectives: Array.isArray(mod.objectives)
      ? mod.objectives.map((o) => String(o).trim()).filter(Boolean).slice(0, 20)
      : [],
    practicalExercise: normalizeBoundedString(mod.practicalExercise, 0, 2500, ''),
    orderIndex: Number(mod.orderIndex) || 1,
    isPublished: Boolean(mod.isPublished),
    facultyCompleted,
    ...(facultyCompletedAt ? { facultyCompletedAt } : {}),
    ...(assignedFacultyUid ? { assignedFacultyUid, assignedFacultyName } : {}),
    ...(existingMod?.createdByUid || actor?.uid
      ? { createdByUid: existingMod?.createdByUid || actor?.uid }
      : {}),
    ...(actor?.uid || existingMod?.updatedByUid
      ? { updatedByUid: actor?.uid || existingMod?.updatedByUid }
      : {}),
    createdAt: idx >= 0 ? db.modules[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) db.modules[idx] = record;
  else db.modules.push(record);
  await persistDb(db);
  return id;
}

export async function assignModuleFaculty(
  moduleId: string,
  facultyUid: string
): Promise<SyllabusModule> {
  const db = getDb();
  const idx = db.modules.findIndex((m) => m.id === moduleId);
  if (idx < 0) {
    throw Object.assign(new Error('Module not found.'), { statusCode: 404 });
  }
  const resolved = resolveStaffMember(db, facultyUid);
  const next: SyllabusModule = {
    ...db.modules[idx],
    updatedAt: nowIso(),
  };
  if (resolved) {
    next.assignedFacultyUid = resolved.uid;
    next.assignedFacultyName = resolved.fullName;
  } else {
    delete next.assignedFacultyUid;
    delete next.assignedFacultyName;
  }
  db.modules[idx] = next;
  await persistDb(db);
  return next;
}

export async function deleteModule(moduleId: string): Promise<void> {
  const db = getDb();
  db.modules = db.modules.filter((m) => m.id !== moduleId);
  await persistDb(db);
}

export async function saveLesson(
  les: Omit<Lesson, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const db = getDb();
  const id = existingId || makeSafeId('les');
  const now = nowIso();
  const idx = db.lessons.findIndex((l) => l.id === id);
  const record: Lesson = {
    id,
    moduleId: les.moduleId,
    weekNumber: Number(les.weekNumber) || 1,
    title: normalizeBoundedString(les.title, 1, 180, 'Untitled Lesson'),
    summary: normalizeBoundedString(les.summary, 0, 1000, ''),
    content: normalizeBoundedString(les.content, 0, 15000, ''),
    videoUrl: sanitizeSafeUrl(les.videoUrl),
    durationMinutes: Number(les.durationMinutes) || 30,
    orderIndex: Number(les.orderIndex) || 1,
    isPublished: Boolean(les.isPublished),
    createdAt: idx >= 0 ? db.lessons[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) db.lessons[idx] = record;
  else db.lessons.push(record);
  await persistDb(db);
  return id;
}

export async function deleteLesson(lessonId: string): Promise<void> {
  const db = getDb();
  db.lessons = db.lessons.filter((l) => l.id !== lessonId);
  db.lessonNotes = db.lessonNotes.filter((n) => n.lessonId !== lessonId);
  await persistDb(db);
}

export async function createLessonResource(
  res: Omit<LessonResource, 'id' | 'createdAt'>
): Promise<string> {
  const db = getDb();
  const id = makeSafeId('res');
  const record: LessonResource = {
    id,
    lessonId: res.lessonId || '',
    moduleId: res.moduleId,
    title: normalizeBoundedString(res.title, 1, 180, 'Resource'),
    resourceType: res.resourceType,
    fileUrl: sanitizeSafeUrl(res.fileUrl),
    fileName: normalizeBoundedString(res.fileName, 1, 200, 'resource'),
    isPublished: Boolean(res.isPublished),
    createdAt: nowIso(),
  };
  db.resources.push(record);
  await persistDb(db);
  return id;
}

export async function deleteLessonResource(resourceId: string): Promise<void> {
  const db = getDb();
  db.resources = db.resources.filter((r) => r.id !== resourceId);
  await persistDb(db);
}

export async function saveAssignment(
  asgn: Omit<Assignment, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string,
  actor?: { uid: string; role: UserRole }
): Promise<string> {
  const db = getDb();
  const id = existingId || makeSafeId('asgn');
  const now = nowIso();
  const idx = db.assignments.findIndex((a) => a.id === id);
  const existingAsgn = idx >= 0 ? db.assignments[idx] : undefined;
  const cleanLessonId = normalizeBoundedString(asgn.lessonId, 0, 120, '');
  const matchedLesson = cleanLessonId
    ? db.lessons.find((l) => l.id === cleanLessonId)
    : undefined;
  const assignmentScope: 'module' | 'chapter' =
    cleanLessonId || asgn.assignmentScope === 'chapter' ? 'chapter' : 'module';

  const actorProfile = actor?.uid ? db.profiles.find((p) => p.uid === actor.uid) : undefined;
  const createdByUid = existingAsgn?.createdByUid || actor?.uid;
  const createdByName = existingAsgn?.createdByName || actorProfile?.fullName;

  let assignedFacultyUid = existingAsgn?.assignedFacultyUid;
  let assignedFacultyName = existingAsgn?.assignedFacultyName;

  if (asgn.assignedFacultyUid !== undefined && (actor?.role === 'super_admin' || !existingAsgn)) {
    const resolved = resolveStaffMember(db, asgn.assignedFacultyUid);
    assignedFacultyUid = resolved?.uid;
    assignedFacultyName = resolved?.fullName;
  } else if (!existingAsgn && actorProfile) {
    assignedFacultyUid = actorProfile.uid;
    assignedFacultyName = actorProfile.fullName;
  }

  const record: Assignment = {
    id,
    title: normalizeBoundedString(asgn.title, 1, 180, 'Assignment'),
    instructions: normalizeBoundedString(asgn.instructions, 0, 6000, ''),
    moduleId: asgn.moduleId,
    weekNumber: Number(asgn.weekNumber) || 1,
    assignmentScope,
    lessonId: cleanLessonId || undefined,
    lessonTitle: matchedLesson?.title || normalizeBoundedString(asgn.lessonTitle, 0, 180, '') || undefined,
    dueDate: normalizeBoundedString(asgn.dueDate, 0, 40, ''),
    maxMarks: Number(asgn.maxMarks) || 100,
    tasks: Array.isArray(asgn.tasks)
      ? asgn.tasks.map((t) => String(t).trim()).filter(Boolean).slice(0, 25)
      : [],
    submissionsEnabled: Boolean(asgn.submissionsEnabled),
    assignedToAll: Boolean(asgn.assignedToAll),
    assignedStudentUids: Array.isArray(asgn.assignedStudentUids)
      ? asgn.assignedStudentUids.slice(0, 200)
      : [],
    isPublished: Boolean(asgn.isPublished),
    ...(createdByUid ? { createdByUid, createdByName } : {}),
    ...(assignedFacultyUid ? { assignedFacultyUid, assignedFacultyName } : {}),
    ...(actor?.uid || existingAsgn?.updatedByUid
      ? { updatedByUid: actor?.uid || existingAsgn?.updatedByUid }
      : {}),
    createdAt: idx >= 0 ? db.assignments[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) db.assignments[idx] = record;
  else db.assignments.push(record);
  await persistDb(db);
  return id;
}

export async function assignAssignmentFaculty(
  assignmentId: string,
  facultyUid: string
): Promise<Assignment> {
  const db = getDb();
  const idx = db.assignments.findIndex((a) => a.id === assignmentId);
  if (idx < 0) {
    throw Object.assign(new Error('Assignment not found.'), { statusCode: 404 });
  }
  const resolved = resolveStaffMember(db, facultyUid);
  const next: Assignment = {
    ...db.assignments[idx],
    updatedAt: nowIso(),
  };
  if (resolved) {
    next.assignedFacultyUid = resolved.uid;
    next.assignedFacultyName = resolved.fullName;
  } else {
    delete next.assignedFacultyUid;
    delete next.assignedFacultyName;
  }
  db.assignments[idx] = next;
  await persistDb(db);
  return next;
}

export async function deleteAssignment(assignmentId: string): Promise<void> {
  const db = getDb();
  db.assignments = db.assignments.filter((a) => a.id !== assignmentId);
  await persistDb(db);
}

export async function createAssignmentFile(
  file: Omit<AssignmentFile, 'id' | 'createdAt'>
): Promise<string> {
  const db = getDb();
  const id = makeSafeId('af');
  const record: AssignmentFile = {
    id,
    assignmentId: file.assignmentId,
    title: normalizeBoundedString(file.title, 1, 180, 'Attachment'),
    fileName: normalizeBoundedString(file.fileName, 1, 200, 'file'),
    fileType: normalizeBoundedString(file.fileType, 0, 80, ''),
    fileUrl: sanitizeSafeUrl(file.fileUrl),
    fileSize: Math.max(0, Number(file.fileSize) || 0),
    isPublished: true,
    createdAt: nowIso(),
  };
  db.assignmentFiles.push(record);
  await persistDb(db);
  return id;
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
  const db = getDb();
  const evalId = `eval_${params.submissionId}`;
  const now = nowIso();
  const maxMarks = Math.max(1, Number(params.maxMarks) || 100);
  const marks = Math.max(0, Math.min(maxMarks, Number(params.marks) || 0));
  const decision = params.decision === 'Resubmission Required' ? 'Resubmission Required' : 'Evaluated';

  const existingIdx = db.evaluations.findIndex((e) => e.id === evalId);
  const evalRecord: Evaluation = {
    id: evalId,
    targetType: params.targetType === 'project' ? 'project' : 'assignment',
    targetId: params.targetId,
    submissionId: params.submissionId,
    studentUid: params.studentUid,
    marks,
    maxMarks,
    feedback: normalizeBoundedString(params.feedback, 0, 3000, ''),
    decision,
    evaluatorUid: params.evaluatorUid,
    evaluatedAt: existingIdx >= 0 ? db.evaluations[existingIdx].evaluatedAt : now,
    updatedAt: now,
  };
  if (existingIdx >= 0) db.evaluations[existingIdx] = evalRecord;
  else db.evaluations.push(evalRecord);

  if (evalRecord.targetType === 'assignment') {
    const subIdx = db.assignmentSubmissions.findIndex((s) => s.id === params.submissionId);
    if (subIdx >= 0) {
      const existingSub = db.assignmentSubmissions[subIdx];
      const priorHistory: AssignmentSubmissionEvent[] =
        Array.isArray(existingSub.submissionHistory) && existingSub.submissionHistory.length > 0
          ? [...existingSub.submissionHistory]
          : [
              {
                id: makeSafeId('hist'),
                status: existingSub.status,
                fileName: existingSub.fileName || '',
                fileUrl: existingSub.fileUrl || '',
                fileType: existingSub.fileType || '',
                fileSize: Number(existingSub.fileSize) || 0,
                notes: existingSub.notes || '',
                timestamp: String(existingSub.updatedAt || existingSub.submittedAt || now),
                eventType: existingSub.status === 'In Progress' ? 'draft' : 'submitted',
                actorUid: existingSub.studentUid,
              },
            ];

      const evalEvent: AssignmentSubmissionEvent = {
        id: makeSafeId('hist'),
        status: decision,
        fileName: existingSub.fileName || '',
        fileUrl: existingSub.fileUrl || '',
        fileType: existingSub.fileType || '',
        fileSize: Number(existingSub.fileSize) || 0,
        notes: existingSub.notes || '',
        timestamp: now,
        eventType: decision === 'Evaluated' ? 'evaluated' : 'resubmission_requested',
        marks,
        maxMarks,
        feedback: evalRecord.feedback,
        actorUid: params.evaluatorUid,
      };

      db.assignmentSubmissions[subIdx] = {
        ...existingSub,
        status: decision,
        completedAt:
          decision === 'Evaluated'
            ? existingSub.completedAt || String(existingSub.submittedAt || now)
            : existingSub.completedAt,
        updatedAt: now,
        submissionHistory: [...priorHistory, evalEvent].slice(-50),
      };
    }
    recalculateLeaderboardEntry(db, params.studentUid);
  } else {
    const subIdx = db.projectSubmissions.findIndex((s) => s.id === params.submissionId);
    if (subIdx >= 0) {
      db.projectSubmissions[subIdx] = {
        ...db.projectSubmissions[subIdx],
        status: decision,
        updatedAt: now,
      };
    }
  }

  await persistDb(db);
}

export async function syncCohortLeaderboard(): Promise<LeaderboardEntry[]> {
  const db = getDb();
  const students = db.profiles.filter((p) => p.role === 'student');
  for (const stu of students) {
    recalculateLeaderboardEntry(db, stu.uid);
  }
  await persistDb(db);
  return getBootstrapData('', true).leaderboard;
}

export async function saveProject(
  proj: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const db = getDb();
  const id = existingId || makeSafeId('proj');
  const now = nowIso();
  const idx = db.projects.findIndex((p) => p.id === id);
  const record: Project = {
    id,
    title: normalizeBoundedString(proj.title, 1, 180, 'Project'),
    description: normalizeBoundedString(proj.description, 0, 3000, ''),
    tools: Array.isArray(proj.tools)
      ? proj.tools.map((t) => String(t).trim()).filter(Boolean).slice(0, 12)
      : [],
    deliverables: Array.isArray(proj.deliverables)
      ? proj.deliverables.map((d) => String(d).trim()).filter(Boolean).slice(0, 20)
      : [],
    datasetUrl: sanitizeSafeUrl(proj.datasetUrl),
    datasetName: normalizeBoundedString(proj.datasetName, 0, 200, ''),
    dueDate: normalizeBoundedString(proj.dueDate, 0, 40, ''),
    maxMarks: Number(proj.maxMarks) || 150,
    isPublished: Boolean(proj.isPublished),
    createdAt: idx >= 0 ? db.projects[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) db.projects[idx] = record;
  else db.projects.push(record);
  await persistDb(db);
  return id;
}

export async function deleteProject(projectId: string): Promise<void> {
  const db = getDb();
  db.projects = db.projects.filter((p) => p.id !== projectId);
  await persistDb(db);
}

export async function saveQuiz(
  quiz: Omit<Quiz, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const db = getDb();
  const id = existingId || makeSafeId('quiz');
  const now = nowIso();
  const idx = db.quizzes.findIndex((q) => q.id === id);
  const record: Quiz = {
    id,
    title: normalizeBoundedString(quiz.title, 1, 180, 'Assessment'),
    description: normalizeBoundedString(quiz.description, 0, 1500, ''),
    weekNumber: Number(quiz.weekNumber) || 1,
    moduleId: quiz.moduleId || '',
    durationMinutes: Number(quiz.durationMinutes) || 15,
    passingPercentage: Number(quiz.passingPercentage) || 70,
    isPublished: Boolean(quiz.isPublished),
    createdAt: idx >= 0 ? db.quizzes[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) db.quizzes[idx] = record;
  else db.quizzes.push(record);
  await persistDb(db);
  return id;
}

export async function deleteQuiz(quizId: string): Promise<void> {
  const db = getDb();
  db.quizzes = db.quizzes.filter((q) => q.id !== quizId);
  await persistDb(db);
}

export async function saveQuizQuestion(
  qq: Omit<QuizQuestion, 'id' | 'createdAt'>,
  existingId?: string
): Promise<string> {
  const db = getDb();
  const id = existingId || makeSafeId('qq');
  const idx = db.quizQuestions.findIndex((q) => q.id === id);
  const record: QuizQuestion = {
    id,
    quizId: qq.quizId,
    questionType: qq.questionType === 'true_false' ? 'true_false' : 'mcq',
    prompt: normalizeBoundedString(qq.prompt, 1, 1500, 'Question'),
    options: Array.isArray(qq.options)
      ? qq.options.map((o) => String(o).trim()).filter(Boolean).slice(0, 6)
      : [],
    correctIndex: Number(qq.correctIndex) || 0,
    explanation: normalizeBoundedString(qq.explanation, 0, 1500, ''),
    points: Number(qq.points) || 10,
    orderIndex: Number(qq.orderIndex) || 1,
    isPublished: Boolean(qq.isPublished),
    createdAt: idx >= 0 ? db.quizQuestions[idx].createdAt : nowIso(),
  };
  if (idx >= 0) db.quizQuestions[idx] = record;
  else db.quizQuestions.push(record);
  await persistDb(db);
  return id;
}

export async function deleteQuizQuestion(questionId: string): Promise<void> {
  const db = getDb();
  db.quizQuestions = db.quizQuestions.filter((q) => q.id !== questionId);
  await persistDb(db);
}

export async function saveAnnouncement(
  ann: Omit<Announcement, 'id' | 'createdAt' | 'updatedAt'>,
  existingId?: string
): Promise<string> {
  const db = getDb();
  const id = existingId || makeSafeId('ann');
  const now = nowIso();
  const idx = db.announcements.findIndex((a) => a.id === id);
  const validCategories: Announcement['category'][] = [
    'General',
    'Assignment',
    'Deadline',
    'Live Session',
    'Instructions',
  ];
  const category = validCategories.includes(ann.category) ? ann.category : 'General';
  const record: Announcement = {
    id,
    title: normalizeBoundedString(ann.title, 1, 180, 'Announcement'),
    body: normalizeBoundedString(ann.body, 0, 3000, ''),
    category,
    isPinned: Boolean(ann.isPinned),
    isPublished: Boolean(ann.isPublished),
    authorUid: ann.authorUid,
    createdAt: idx >= 0 ? db.announcements[idx].createdAt : now,
    updatedAt: now,
  };
  if (idx >= 0) db.announcements[idx] = record;
  else db.announcements.push(record);
  await persistDb(db);
  return id;
}

export async function deleteAnnouncement(announcementId: string): Promise<void> {
  const db = getDb();
  db.announcements = db.announcements.filter((a) => a.id !== announcementId);
  await persistDb(db);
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
}): Promise<Certificate> {
  const db = getDb();
  const certId = params.certificateId.trim().replace(/[^a-zA-Z0-9_\-]/g, '_');
  if (!certId) {
    throw Object.assign(new Error('Invalid certificate ID.'), { statusCode: 400 });
  }
  const cert: Certificate = {
    id: certId,
    certificateId: certId,
    studentUid: params.studentUid,
    studentName: normalizeBoundedString(params.studentName, 1, 120, 'Intern Candidate'),
    internshipTitle: normalizeBoundedString(params.internshipTitle, 1, 180, 'Data Analyst Internship'),
    duration: normalizeBoundedString(params.duration, 1, 80, '6 Months'),
    completionDate: normalizeBoundedString(params.completionDate, 1, 40, nowIso().slice(0, 10)),
    organizationName: normalizeBoundedString(params.organizationName, 1, 160, 'DataCraft Analytics Academy'),
    authorizedSignatory: normalizeBoundedString(params.authorizedSignatory, 1, 160, 'Director'),
    verificationUrl: sanitizeSafeUrl(params.verificationUrl),
    status: 'Issued',
    issuedByUid: params.issuedByUid,
    issuedAt: nowIso(),
  };

  const idx = db.certificates.findIndex((c) => c.certificateId === certId || c.id === certId);
  if (idx >= 0) db.certificates[idx] = cert;
  else db.certificates.push(cert);

  const stuIdx = db.profiles.findIndex((p) => p.uid === params.studentUid);
  if (stuIdx >= 0) {
    db.profiles[stuIdx] = {
      ...db.profiles[stuIdx],
      internshipStatus: 'Completed',
      updatedAt: nowIso(),
    };
  }

  await persistDb(db);
  return cert;
}

export async function updateCertificateStatus(
  certificateId: string,
  status: 'Issued' | 'Revoked'
): Promise<void> {
  const db = getDb();
  const idx = db.certificates.findIndex(
    (c) => c.certificateId === certificateId || c.id === certificateId
  );
  if (idx < 0) {
    throw Object.assign(new Error('Certificate not found.'), { statusCode: 404 });
  }
  db.certificates[idx] = {
    ...db.certificates[idx],
    status: status === 'Revoked' ? 'Revoked' : 'Issued',
  };
  await persistDb(db);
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
  const db = getDb();
  const idx = db.certificates.findIndex(
    (c) => c.certificateId === certificateId || c.id === certificateId
  );
  if (idx < 0) {
    throw Object.assign(new Error('Certificate not found.'), { statusCode: 404 });
  }
  const existing = db.certificates[idx];
  const updated: Certificate = {
    ...existing,
    studentName:
      updates.studentName !== undefined
        ? normalizeBoundedString(updates.studentName, 1, 120, existing.studentName)
        : existing.studentName,
    internshipTitle:
      updates.internshipTitle !== undefined
        ? normalizeBoundedString(updates.internshipTitle, 1, 180, existing.internshipTitle)
        : existing.internshipTitle,
    duration:
      updates.duration !== undefined
        ? normalizeBoundedString(updates.duration, 1, 80, existing.duration)
        : existing.duration,
    completionDate:
      updates.completionDate !== undefined
        ? normalizeBoundedString(updates.completionDate, 1, 40, existing.completionDate)
        : existing.completionDate,
    organizationName:
      updates.organizationName !== undefined
        ? normalizeBoundedString(updates.organizationName, 1, 160, existing.organizationName)
        : existing.organizationName,
    authorizedSignatory:
      updates.authorizedSignatory !== undefined
        ? normalizeBoundedString(
            updates.authorizedSignatory,
            1,
            160,
            existing.authorizedSignatory
          )
        : existing.authorizedSignatory,
    verificationUrl:
      updates.verificationUrl !== undefined && updates.verificationUrl.trim()
        ? sanitizeSafeUrl(updates.verificationUrl)
        : existing.verificationUrl,
    status:
      updates.status !== undefined
        ? updates.status === 'Revoked'
          ? 'Revoked'
          : 'Issued'
        : existing.status,
  };
  db.certificates[idx] = updated;
  await persistDb(db);
  return updated;
}

export async function syncCurriculumFromAdmin(
  adminUid: string
): Promise<{ seeded: boolean; message: string }> {
  const db = getDb();
  const bundle = applySeedCurriculumToState(db, adminUid);
  await persistDb(db);
  return {
    seeded: true,
    message: `Synchronized ${bundle.programs.length} programs, ${bundle.modules.length} modules, ${bundle.lessons.length} lessons, ${bundle.assignments.length} assignments, ${bundle.projects.length} real-world projects, and ${bundle.quizzes.length} assessments.`,
  };
}

// --- Super Admin Team (Faculty & Admin) Management ---

export interface StaffAccountSummary {
  uid: string;
  fullName: string;
  email: string;
  role: 'admin' | 'super_admin';
  degree: string;
  phoneNumber: string;
  internshipStatus: UserProfile['internshipStatus'];
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export function listStaffAccounts(): StaffAccountSummary[] {
  const db = getDb();
  const userMap = new Map(db.users.map((u) => [u.uid, u]));
  return db.profiles
    .filter((p) => p.role === 'admin' || p.role === 'super_admin')
    .map((p) => {
      const user = userMap.get(p.uid);
      return {
        uid: p.uid,
        fullName: p.fullName,
        email: p.email,
        role: (p.role === 'super_admin' ? 'super_admin' : 'admin') as 'admin' | 'super_admin',
        degree: p.degree || (p.role === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'),
        phoneNumber: p.phoneNumber || 'Not provided',
        internshipStatus: p.internshipStatus || 'Active',
        isDemo: Boolean(user?.isDemo),
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      };
    })
    .sort((a, b) => {
      if (a.role !== b.role) return a.role === 'super_admin' ? -1 : 1;
      return a.fullName.localeCompare(b.fullName);
    });
}

export async function createStaffAccount(params: {
  fullName: string;
  email: string;
  password: string;
  role: 'admin' | 'super_admin';
  title?: string;
  phoneNumber?: string;
}): Promise<StaffAccountSummary> {
  const db = getDb();
  const email = normalizeEmail(params.email || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Please provide a valid email address.'), { statusCode: 400 });
  }
  if (typeof params.password !== 'string' || params.password.length < 8) {
    throw Object.assign(new Error('Password must be at least 8 characters long.'), {
      statusCode: 400,
    });
  }
  if (db.users.some((u) => u.email === email)) {
    throw Object.assign(new Error('An account with this email already exists.'), {
      statusCode: 409,
    });
  }

  const nextRole: 'admin' | 'super_admin' =
    params.role === 'super_admin' ? 'super_admin' : 'admin';
  const uid = makeSafeId(nextRole === 'super_admin' ? 'superadmin' : 'faculty');
  const now = nowIso();
  const fullName = normalizeBoundedString(
    params.fullName,
    2,
    120,
    nextRole === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'
  );
  const degree = normalizeBoundedString(
    params.title,
    2,
    120,
    nextRole === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'
  );
  const phoneNumber = normalizeBoundedString(params.phoneNumber, 5, 30, 'Not provided');

  const user: StoredUser = {
    uid,
    email,
    role: nextRole,
    passwordHash: hashPassword(params.password),
    createdAt: now,
  };
  const profile: UserProfile = {
    id: uid,
    uid,
    fullName,
    email,
    phoneNumber,
    collegeName: 'DataCraft Analytics Academy',
    degree,
    graduationYear: 2026,
    role: nextRole,
    internshipStatus: 'Active',
    programId: DEFAULT_PROGRAM_ID,
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(user);
  db.profiles.push(profile);
  await persistDb(db);

  return {
    uid,
    fullName,
    email,
    role: nextRole,
    degree,
    phoneNumber,
    internshipStatus: 'Active',
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };
}

export async function updateStaffAccount(
  targetUid: string,
  actorUid: string,
  updates: {
    fullName?: string;
    role?: 'admin' | 'super_admin';
    title?: string;
    phoneNumber?: string;
    internshipStatus?: 'Active' | 'Suspended';
    newPassword?: string;
  }
): Promise<StaffAccountSummary> {
  const db = getDb();
  const uIdx = db.users.findIndex((u) => u.uid === targetUid);
  const pIdx = db.profiles.findIndex((p) => p.uid === targetUid);
  if (uIdx < 0 || pIdx < 0) {
    throw Object.assign(new Error('Faculty or Admin account not found.'), { statusCode: 404 });
  }
  const user = db.users[uIdx];
  const profile = db.profiles[pIdx];
  if (!isStaffRole(user.role)) {
    throw Object.assign(new Error('Target account is not a Faculty or Admin user.'), {
      statusCode: 400,
    });
  }

  const nextRole: 'admin' | 'super_admin' =
    updates.role === 'super_admin'
      ? 'super_admin'
      : updates.role === 'admin'
        ? 'admin'
        : user.role === 'super_admin'
          ? 'super_admin'
          : 'admin';

  const nextStatus: UserProfile['internshipStatus'] =
    updates.internshipStatus === 'Suspended'
      ? 'Suspended'
      : updates.internshipStatus === 'Active'
        ? 'Active'
        : profile.internshipStatus;

  if (targetUid === actorUid && nextRole !== 'super_admin') {
    throw Object.assign(new Error('You cannot demote your own Super Admin role.'), {
      statusCode: 400,
    });
  }
  if (targetUid === actorUid && nextStatus === 'Suspended') {
    throw Object.assign(new Error('You cannot suspend your own active account.'), {
      statusCode: 400,
    });
  }

  const activeRealSupersAfter = db.users.filter((u) => {
    if (u.isDemo) return false;
    const p = db.profiles.find((pr) => pr.uid === u.uid);
    const effectiveRole = u.uid === targetUid ? nextRole : u.role;
    const effectiveStatus =
      u.uid === targetUid ? nextStatus : p?.internshipStatus || 'Active';
    return effectiveRole === 'super_admin' && effectiveStatus !== 'Suspended';
  });
  if (!user.isDemo && user.role === 'super_admin' && activeRealSupersAfter.length === 0) {
    throw Object.assign(
      new Error('At least one active Super Admin account must remain.'),
      { statusCode: 400 }
    );
  }

  if (typeof updates.newPassword === 'string' && updates.newPassword.length > 0) {
    if (updates.newPassword.length < 8) {
      throw Object.assign(new Error('New password must be at least 8 characters long.'), {
        statusCode: 400,
      });
    }
    user.passwordHash = hashPassword(updates.newPassword);
  }

  const now = nowIso();
  user.role = nextRole;
  db.users[uIdx] = user;

  const nextFullName =
    updates.fullName !== undefined
      ? normalizeBoundedString(updates.fullName, 2, 120, profile.fullName)
      : profile.fullName;

  db.profiles[pIdx] = {
    ...profile,
    fullName: nextFullName,
    degree:
      updates.title !== undefined
        ? normalizeBoundedString(
            updates.title,
            2,
            120,
            nextRole === 'super_admin' ? 'Super Administrator' : 'Analytics Faculty'
          )
        : profile.degree,
    phoneNumber:
      updates.phoneNumber !== undefined
        ? normalizeBoundedString(updates.phoneNumber, 5, 30, profile.phoneNumber)
        : profile.phoneNumber,
    role: nextRole,
    internshipStatus: nextStatus,
    updatedAt: now,
  };

  if (nextFullName !== profile.fullName) {
    db.profiles.forEach((p) => {
      if (p.assignedFacultyUid === targetUid) {
        p.assignedFacultyName = nextFullName;
      }
    });
    db.modules.forEach((m) => {
      if (m.assignedFacultyUid === targetUid) {
        m.assignedFacultyName = nextFullName;
      }
    });
    db.assignments.forEach((a) => {
      if (a.assignedFacultyUid === targetUid) {
        a.assignedFacultyName = nextFullName;
      }
      if (a.createdByUid === targetUid) {
        a.createdByName = nextFullName;
      }
    });
  }

  await persistDb(db);
  const updatedProfile = db.profiles[pIdx];
  return {
    uid: updatedProfile.uid,
    fullName: updatedProfile.fullName,
    email: updatedProfile.email,
    role: nextRole,
    degree: updatedProfile.degree,
    phoneNumber: updatedProfile.phoneNumber,
    internshipStatus: updatedProfile.internshipStatus,
    isDemo: Boolean(user.isDemo),
    createdAt: updatedProfile.createdAt,
    updatedAt: updatedProfile.updatedAt,
  };
}

export async function deleteStaffAccount(
  targetUid: string,
  actorUid: string
): Promise<void> {
  if (targetUid === actorUid) {
    throw Object.assign(new Error('You cannot remove your own currently signed-in account.'), {
      statusCode: 400,
    });
  }
  const db = getDb();
  const user = db.users.find((u) => u.uid === targetUid);
  if (!user || !isStaffRole(user.role)) {
    throw Object.assign(new Error('Faculty or Admin account not found.'), { statusCode: 404 });
  }
  if (user.isDemo) {
    throw Object.assign(new Error('Demo preview accounts cannot be deleted.'), {
      statusCode: 400,
    });
  }
  if (user.role === 'super_admin') {
    const remainingSupers = db.users.filter(
      (u) => !u.isDemo && u.uid !== targetUid && u.role === 'super_admin'
    );
    if (remainingSupers.length === 0) {
      throw Object.assign(
        new Error('At least one Super Admin account must remain.'),
        { statusCode: 400 }
      );
    }
  }
  db.users = db.users.filter((u) => u.uid !== targetUid);
  db.profiles = db.profiles.filter((p) => p.uid !== targetUid);
  db.profiles.forEach((p) => {
    if (p.assignedFacultyUid === targetUid) {
      delete p.assignedFacultyUid;
      delete p.assignedFacultyName;
    }
  });
  db.modules.forEach((m) => {
    if (m.assignedFacultyUid === targetUid) {
      delete m.assignedFacultyUid;
      delete m.assignedFacultyName;
    }
  });
  db.assignments.forEach((a) => {
    if (a.assignedFacultyUid === targetUid) {
      delete a.assignedFacultyUid;
      delete a.assignedFacultyName;
    }
  });
  await persistDb(db);
}

// --- Super Admin Student Governance ---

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
  const db = getDb();
  const email = normalizeEmail(params.email || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw Object.assign(new Error('Please enter a valid student email address.'), {
      statusCode: 400,
    });
  }
  if (typeof params.password !== 'string' || params.password.length < 6) {
    throw Object.assign(new Error('Password must be at least 6 characters long.'), {
      statusCode: 400,
    });
  }
  if (db.users.some((u) => u.email === email)) {
    throw Object.assign(new Error('An account with this email already exists.'), {
      statusCode: 409,
    });
  }

  const allowedStatuses: UserProfile['internshipStatus'][] = [
    'Active',
    'Completed',
    'Suspended',
    'Pending',
  ];
  const internshipStatus: UserProfile['internshipStatus'] =
    params.internshipStatus && allowedStatuses.includes(params.internshipStatus)
      ? params.internshipStatus
      : 'Active';

  const resolvedFaculty = resolveStaffMember(db, params.assignedFacultyUid);
  const rawYear = Number(params.graduationYear);
  const graduationYear =
    Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2040 ? Math.round(rawYear) : 2026;

  const uid = makeSafeId('stu');
  const now = nowIso();
  const user: StoredUser = {
    uid,
    email,
    role: 'student',
    passwordHash: hashPassword(params.password),
    createdAt: now,
  };
  const profile: UserProfile = {
    id: uid,
    uid,
    fullName: normalizeBoundedString(params.fullName, 2, 120, 'Intern Candidate'),
    email,
    phoneNumber: normalizeBoundedString(params.phoneNumber, 5, 30, 'Not provided'),
    collegeName: normalizeBoundedString(params.collegeName, 2, 160, 'Partner University'),
    degree: normalizeBoundedString(params.degree, 2, 120, 'B.Tech / B.Sc'),
    graduationYear,
    role: 'student',
    internshipStatus,
    programId:
      typeof params.programId === 'string' && params.programId.trim()
        ? params.programId.trim().slice(0, 120)
        : DEFAULT_PROGRAM_ID,
    ...(resolvedFaculty
      ? {
          assignedFacultyUid: resolvedFaculty.uid,
          assignedFacultyName: resolvedFaculty.fullName,
        }
      : {}),
    createdAt: now,
    updatedAt: now,
  };

  db.users.push(user);
  db.profiles.push(profile);
  recalculateLeaderboardEntry(db, uid);
  await persistDb(db);
  return profile;
}

export async function updateStudentBySuperAdmin(
  targetUid: string,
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
  const db = getDb();
  const uIdx = db.users.findIndex((u) => u.uid === targetUid);
  const pIdx = db.profiles.findIndex((p) => p.uid === targetUid);
  if (uIdx < 0 || pIdx < 0) {
    throw Object.assign(new Error('Student account not found.'), { statusCode: 404 });
  }
  const user = db.users[uIdx];
  const profile = db.profiles[pIdx];
  if (user.role !== 'student') {
    throw Object.assign(new Error('Target account is not a student.'), { statusCode: 400 });
  }

  let nextEmail = profile.email;
  if (typeof updates.email === 'string' && updates.email.trim()) {
    const normalized = normalizeEmail(updates.email);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw Object.assign(new Error('Please enter a valid email address.'), { statusCode: 400 });
    }
    if (normalized !== user.email && db.users.some((u) => u.email === normalized)) {
      throw Object.assign(new Error('Another account already uses this email address.'), {
        statusCode: 409,
      });
    }
    nextEmail = normalized;
    user.email = normalized;
  }

  if (typeof updates.newPassword === 'string' && updates.newPassword.length > 0) {
    if (updates.newPassword.length < 6) {
      throw Object.assign(new Error('New password must be at least 6 characters long.'), {
        statusCode: 400,
      });
    }
    user.passwordHash = hashPassword(updates.newPassword);
  }

  const allowedStatuses: UserProfile['internshipStatus'][] = [
    'Active',
    'Completed',
    'Suspended',
    'Pending',
  ];
  const nextStatus =
    updates.internshipStatus && allowedStatuses.includes(updates.internshipStatus)
      ? updates.internshipStatus
      : profile.internshipStatus;

  const rawYear =
    updates.graduationYear !== undefined ? Number(updates.graduationYear) : profile.graduationYear;
  const graduationYear =
    Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2040
      ? Math.round(rawYear)
      : profile.graduationYear;

  let assignedFacultyUid = profile.assignedFacultyUid;
  let assignedFacultyName = profile.assignedFacultyName;
  if (updates.assignedFacultyUid !== undefined) {
    const resolved = resolveStaffMember(db, updates.assignedFacultyUid);
    assignedFacultyUid = resolved?.uid;
    assignedFacultyName = resolved?.fullName;
  }

  const nextProfile: UserProfile = {
    ...profile,
    fullName:
      updates.fullName !== undefined
        ? normalizeBoundedString(updates.fullName, 2, 120, profile.fullName)
        : profile.fullName,
    email: nextEmail,
    phoneNumber:
      updates.phoneNumber !== undefined
        ? normalizeBoundedString(updates.phoneNumber, 5, 30, 'Not provided')
        : profile.phoneNumber,
    collegeName:
      updates.collegeName !== undefined
        ? normalizeBoundedString(updates.collegeName, 2, 160, profile.collegeName)
        : profile.collegeName,
    degree:
      updates.degree !== undefined
        ? normalizeBoundedString(updates.degree, 2, 120, profile.degree)
        : profile.degree,
    graduationYear,
    internshipStatus: nextStatus,
    programId:
      typeof updates.programId === 'string' && updates.programId.trim()
        ? updates.programId.trim().slice(0, 120)
        : profile.programId,
    updatedAt: nowIso(),
  };

  if (assignedFacultyUid) {
    nextProfile.assignedFacultyUid = assignedFacultyUid;
    nextProfile.assignedFacultyName = assignedFacultyName;
  } else {
    delete nextProfile.assignedFacultyUid;
    delete nextProfile.assignedFacultyName;
  }

  db.users[uIdx] = user;
  db.profiles[pIdx] = nextProfile;
  recalculateLeaderboardEntry(db, targetUid);
  await persistDb(db);
  return nextProfile;
}

export async function deleteStudentBySuperAdmin(targetUid: string): Promise<void> {
  const db = getDb();
  const user = db.users.find((u) => u.uid === targetUid);
  if (!user || user.role !== 'student') {
    throw Object.assign(new Error('Student account not found.'), { statusCode: 404 });
  }
  if (user.isDemo) {
    throw Object.assign(new Error('Demo preview accounts cannot be deleted.'), {
      statusCode: 400,
    });
  }

  db.users = db.users.filter((u) => u.uid !== targetUid);
  db.profiles = db.profiles.filter((p) => p.uid !== targetUid);
  db.lessonProgress = db.lessonProgress.filter((lp) => lp.studentUid !== targetUid);
  db.lessonNotes = db.lessonNotes.filter((ln) => ln.studentUid !== targetUid);
  db.assignmentSubmissions = db.assignmentSubmissions.filter((s) => s.studentUid !== targetUid);
  db.projectSubmissions = db.projectSubmissions.filter((s) => s.studentUid !== targetUid);
  db.evaluations = db.evaluations.filter((e) => e.studentUid !== targetUid);
  db.quizAttempts = db.quizAttempts.filter((qa) => qa.studentUid !== targetUid);
  db.certificates = db.certificates.filter((c) => c.studentUid !== targetUid);
  db.leaderboard = db.leaderboard.filter((l) => l.studentUid !== targetUid);
  db.assignments.forEach((a) => {
    if (Array.isArray(a.assignedStudentUids) && a.assignedStudentUids.includes(targetUid)) {
      a.assignedStudentUids = a.assignedStudentUids.filter((id) => id !== targetUid);
    }
  });

  await persistDb(db);
}
