import crypto from 'crypto';
import { Pool, type PoolClient, type PoolConfig } from 'pg';
import type {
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
  PasswordResetRequest,
  Project,
  ProjectSubmission,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  SyllabusModule,
  UserProfile,
} from '../src/types/portal.ts';

export interface PostgresPortalStateSnapshot {
  users: Array<{
    uid: string;
    email: string;
    role: 'student' | 'admin' | 'super_admin';
    passwordHash: string;
    encryptedPassword?: string;
    recoveryPinHash?: string;
    recoveryFailedAttempts?: number;
    recoveryLockedUntil?: string;
    createdAt: string;
  }>;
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
  passwordResetRequests: PasswordResetRequest[];
  recoveryLockouts?: Record<string, { failedAttempts: number; lockedUntil?: string }>;
  meta: {
    version: number;
    curriculumSeeded: boolean;
    seededAt?: string;
  };
}

let pgPool: Pool | null = null;
let lastSectionHashes: Record<string, string> = {};
let persistChain: Promise<void> = Promise.resolve();

function sanitizeConnectionString(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let cleaned = raw.trim();
  if (!cleaned) return '';

  // Strip surrounding matching quotes if copied from .env/UI
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }

  // Strip accidental "psql " prefix copied from managed DB dashboards
  if (/^psql\s+/i.test(cleaned)) {
    cleaned = cleaned.replace(/^psql\s+/i, '').trim();
    if (
      (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
      (cleaned.startsWith("'") && cleaned.endsWith("'"))
    ) {
      cleaned = cleaned.slice(1, -1).trim();
    }
  }

  // Must explicitly be a postgres:// or postgresql:// URI so pg-connection-string
  // never falls back to new URL(input, 'postgres://base') -> host: 'base'
  if (!/^postgres(?:ql)?:\/\//i.test(cleaned)) {
    return '';
  }

  const afterScheme = cleaned.replace(/^postgres(?:ql)?:\/\//i, '').split(/[/?#]/)[0] || '';
  const hostPort = afterScheme.includes('@')
    ? afterScheme.slice(afterScheme.lastIndexOf('@') + 1)
    : afterScheme;
  const hostOnly = hostPort.replace(/:\d+$/, '').trim().toLowerCase();

  if (
    !hostOnly ||
    hostOnly === 'base' ||
    hostOnly === 'host' ||
    hostOnly === '<host>' ||
    hostOnly === 'none' ||
    hostOnly === 'null' ||
    hostOnly === 'undefined' ||
    hostOnly.includes('<') ||
    hostOnly.includes('>') ||
    /\s/.test(hostOnly)
  ) {
    return '';
  }

  return cleaned;
}

function getConnectionStringFromEnv(): string {
  const candidates = [
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRESQL_URL,
  ];
  for (const val of candidates) {
    const cleaned = sanitizeConnectionString(val);
    if (cleaned) {
      return cleaned;
    }
  }
  return '';
}

function parseSslSetting(
  connectionString: string,
  host?: string
): boolean | { rejectUnauthorized: boolean } {
  const explicitSsl = (
    process.env.PGSSL ||
    process.env.DATABASE_SSL ||
    process.env.POSTGRES_SSL ||
    ''
  )
    .trim()
    .toLowerCase();

  const rejectUnauthorized = process.env.PGSSL_REJECT_UNAUTHORIZED === 'true';

  if (explicitSsl === 'false' || explicitSsl === '0' || explicitSsl === 'disable') {
    return false;
  }
  if (explicitSsl === 'true' || explicitSsl === '1' || explicitSsl === 'require') {
    return { rejectUnauthorized };
  }

  if (connectionString) {
    try {
      const parsed = new URL(connectionString);
      const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
      const sslParam = (parsed.searchParams.get('ssl') || '').toLowerCase();
      if (sslMode === 'disable' || sslParam === 'false' || sslParam === '0') {
        return false;
      }
      if (
        sslMode === 'require' ||
        sslMode === 'verify-ca' ||
        sslMode === 'verify-full' ||
        sslMode === 'prefer' ||
        sslParam === 'true' ||
        sslParam === '1'
      ) {
        return { rejectUnauthorized };
      }
      const hostname = parsed.hostname.toLowerCase();
      if (
        hostname.includes('neon.tech') ||
        hostname.includes('supabase.') ||
        hostname.includes('rds.amazonaws.com') ||
        hostname.includes('render.com')
      ) {
        return { rejectUnauthorized };
      }
    } catch {
      // Fallback below
    }
  }

  if (host) {
    const lowerHost = host.toLowerCase();
    if (
      lowerHost.includes('neon.tech') ||
      lowerHost.includes('supabase.') ||
      lowerHost.includes('rds.amazonaws.com') ||
      lowerHost.includes('render.com')
    ) {
      return { rejectUnauthorized };
    }
  }

  return false;
}

function cleanEnvIdentifier(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let cleaned = raw.trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'"))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  const lower = cleaned.toLowerCase();
  if (!cleaned || lower === 'none' || lower === 'null' || lower === 'undefined' || lower === 'false') {
    return '';
  }
  return cleaned;
}

export function buildPostgresPoolConfig(): PoolConfig | null {
  const connectionString = getConnectionStringFromEnv();
  const maxPool = Math.max(2, Math.min(30, Number(process.env.PGPOOL_MAX) || 10));

  if (connectionString) {
    return {
      connectionString,
      ssl: parseSslSetting(connectionString),
      max: maxPool,
      connectionTimeoutMillis: 8000,
      idleTimeoutMillis: 30000,
    };
  }

  const host = cleanEnvIdentifier(
    process.env.PGHOST || process.env.POSTGRES_HOST || process.env.SQL_HOST
  );
  const database = cleanEnvIdentifier(
    process.env.PGDATABASE ||
      process.env.POSTGRES_DB ||
      process.env.POSTGRES_DATABASE ||
      process.env.SQL_DB_NAME
  );
  const user = cleanEnvIdentifier(
    process.env.PGUSER || process.env.POSTGRES_USER || process.env.SQL_USER
  );
  const password =
    process.env.PGPASSWORD ??
    process.env.POSTGRES_PASSWORD ??
    process.env.SQL_PASSWORD ??
    '';
  const port = Number(process.env.PGPORT || process.env.POSTGRES_PORT || 5432);

  if (!host || !database || !user) {
    return null;
  }

  return {
    host,
    port: Number.isFinite(port) && port > 0 ? port : 5432,
    database,
    user,
    password: String(password),
    ssl: parseSslSetting('', host),
    max: maxPool,
    connectionTimeoutMillis: 8000,
    idleTimeoutMillis: 30000,
  };
}

export function isPostgresConfigured(): boolean {
  return buildPostgresPoolConfig() !== null;
}

function getPool(): Pool {
  if (pgPool) return pgPool;
  const config = buildPostgresPoolConfig();
  if (!config) {
    throw new Error('PostgreSQL configuration is not present in environment variables.');
  }
  pgPool = new Pool(config);
  pgPool.on('error', (err) => {
    console.error('Unexpected idle PostgreSQL client error:', err.message);
  });
  return pgPool;
}

function hashSerialized(serialized: string): string {
  return crypto.createHash('sha256').update(serialized).digest('hex');
}

export async function initializePostgresSchema(): Promise<void> {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS portal_meta (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_users (
        uid TEXT PRIMARY KEY,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        encrypted_password TEXT,
        recovery_pin_hash TEXT,
        recovery_failed_attempts INTEGER NOT NULL DEFAULT 0,
        recovery_locked_until TEXT,
        created_at TEXT NOT NULL
      );

      ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS encrypted_password TEXT;
      ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS recovery_pin_hash TEXT;
      ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS recovery_failed_attempts INTEGER NOT NULL DEFAULT 0;
      ALTER TABLE portal_users ADD COLUMN IF NOT EXISTS recovery_locked_until TEXT;

      CREATE TABLE IF NOT EXISTS portal_profiles (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL,
        full_name TEXT NOT NULL,
        role TEXT NOT NULL,
        internship_status TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS portal_programs (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_modules (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_lessons (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_resources (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_lesson_progress (
        id TEXT PRIMARY KEY,
        student_uid TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_assignments (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_assignment_files (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_assignment_submissions (
        id TEXT PRIMARY KEY,
        assignment_id TEXT NOT NULL,
        student_uid TEXT NOT NULL,
        status TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_evaluations (
        id TEXT PRIMARY KEY,
        student_uid TEXT NOT NULL,
        target_type TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_projects (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_project_submissions (
        id TEXT PRIMARY KEY,
        project_id TEXT NOT NULL,
        student_uid TEXT NOT NULL,
        status TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_quizzes (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_quiz_questions (
        id TEXT PRIMARY KEY,
        quiz_id TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_quiz_attempts (
        id TEXT PRIMARY KEY,
        quiz_id TEXT NOT NULL,
        student_uid TEXT NOT NULL,
        percentage INTEGER NOT NULL,
        passed BOOLEAN NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_announcements (
        id TEXT PRIMARY KEY,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_certificates (
        id TEXT PRIMARY KEY,
        certificate_id TEXT NOT NULL UNIQUE,
        student_uid TEXT NOT NULL,
        status TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_leaderboard (
        id TEXT PRIMARY KEY,
        student_uid TEXT NOT NULL UNIQUE,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_lesson_notes (
        id TEXT PRIMARY KEY,
        student_uid TEXT NOT NULL,
        lesson_id TEXT NOT NULL,
        module_id TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE IF NOT EXISTS portal_password_resets (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        data JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_portal_lesson_progress_student ON portal_lesson_progress (student_uid);
      CREATE INDEX IF NOT EXISTS idx_portal_lesson_notes_student ON portal_lesson_notes (student_uid);
      CREATE INDEX IF NOT EXISTS idx_portal_asgn_sub_student ON portal_assignment_submissions (student_uid);
      CREATE INDEX IF NOT EXISTS idx_portal_proj_sub_student ON portal_project_submissions (student_uid);
      CREATE INDEX IF NOT EXISTS idx_portal_quiz_attempts_student ON portal_quiz_attempts (student_uid);
      CREATE INDEX IF NOT EXISTS idx_portal_certificates_student ON portal_certificates (student_uid);
      CREATE INDEX IF NOT EXISTS idx_portal_password_resets_uid ON portal_password_resets (uid);
    `);
  } finally {
    client.release();
  }
}

export async function getOrCreatePostgresSessionSecret(): Promise<string> {
  const pool = getPool();
  const existing = await pool.query<{ value: { secret?: string } }>(
    `SELECT value FROM portal_meta WHERE key = $1`,
    ['session_secret']
  );
  const storedSecret = existing.rows[0]?.value?.secret;
  if (typeof storedSecret === 'string' && storedSecret.length >= 32) {
    return storedSecret;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  await pool.query(
    `INSERT INTO portal_meta (key, value, updated_at)
     VALUES ($1, $2::jsonb, NOW())
     ON CONFLICT (key) DO NOTHING`,
    ['session_secret', JSON.stringify({ secret: generated })]
  );
  const reread = await pool.query<{ value: { secret?: string } }>(
    `SELECT value FROM portal_meta WHERE key = $1`,
    ['session_secret']
  );
  return reread.rows[0]?.value?.secret || generated;
}

export async function loadPortalStateFromPostgres(): Promise<PostgresPortalStateSnapshot | null> {
  const pool = getPool();
  const metaRes = await pool.query<{ value: PostgresPortalStateSnapshot['meta'] }>(
    `SELECT value FROM portal_meta WHERE key = $1`,
    ['portal_seed_meta']
  );
  const lockoutsRes = await pool.query<{
    value: Record<string, { failedAttempts: number; lockedUntil?: string }>;
  }>(`SELECT value FROM portal_meta WHERE key = $1`, ['recovery_lockouts']);
  const usersRes = await pool.query<{
    uid: string;
    email: string;
    role: 'student' | 'admin' | 'super_admin';
    password_hash: string;
    encrypted_password: string | null;
    recovery_pin_hash: string | null;
    recovery_failed_attempts: number | null;
    recovery_locked_until: string | null;
    created_at: string;
  }>(
    `SELECT uid, email, role, password_hash, encrypted_password, recovery_pin_hash, recovery_failed_attempts, recovery_locked_until, created_at FROM portal_users`
  );
  const programsRes = await pool.query<{ data: InternshipProgram }>(
    `SELECT data FROM portal_programs`
  );

  if (
    metaRes.rowCount === 0 &&
    usersRes.rowCount === 0 &&
    programsRes.rowCount === 0
  ) {
    return null;
  }

  const [
    profilesRes,
    modulesRes,
    lessonsRes,
    resourcesRes,
    lessonProgressRes,
    assignmentsRes,
    assignmentFilesRes,
    assignmentSubmissionsRes,
    evaluationsRes,
    projectsRes,
    projectSubmissionsRes,
    quizzesRes,
    quizQuestionsRes,
    quizAttemptsRes,
    announcementsRes,
    certificatesRes,
    leaderboardRes,
    lessonNotesRes,
    passwordResetsRes,
  ] = await Promise.all([
    pool.query<{ data: UserProfile }>(`SELECT data FROM portal_profiles`),
    pool.query<{ data: SyllabusModule }>(`SELECT data FROM portal_modules`),
    pool.query<{ data: Lesson }>(`SELECT data FROM portal_lessons`),
    pool.query<{ data: LessonResource }>(`SELECT data FROM portal_resources`),
    pool.query<{ data: LessonProgress }>(`SELECT data FROM portal_lesson_progress`),
    pool.query<{ data: Assignment }>(`SELECT data FROM portal_assignments`),
    pool.query<{ data: AssignmentFile }>(`SELECT data FROM portal_assignment_files`),
    pool.query<{ data: AssignmentSubmission }>(`SELECT data FROM portal_assignment_submissions`),
    pool.query<{ data: Evaluation }>(`SELECT data FROM portal_evaluations`),
    pool.query<{ data: Project }>(`SELECT data FROM portal_projects`),
    pool.query<{ data: ProjectSubmission }>(`SELECT data FROM portal_project_submissions`),
    pool.query<{ data: Quiz }>(`SELECT data FROM portal_quizzes`),
    pool.query<{ data: QuizQuestion }>(`SELECT data FROM portal_quiz_questions`),
    pool.query<{ data: QuizAttempt }>(`SELECT data FROM portal_quiz_attempts`),
    pool.query<{ data: Announcement }>(`SELECT data FROM portal_announcements`),
    pool.query<{ data: Certificate }>(`SELECT data FROM portal_certificates`),
    pool.query<{ data: LeaderboardEntry }>(`SELECT data FROM portal_leaderboard`),
    pool.query<{ data: LessonNote }>(`SELECT data FROM portal_lesson_notes`),
    pool.query<{ data: PasswordResetRequest }>(`SELECT data FROM portal_password_resets`),
  ]);

  const snapshot: PostgresPortalStateSnapshot = {
    users: usersRes.rows.map((u) => ({
      uid: u.uid,
      email: u.email,
      role: u.role === 'super_admin' ? 'super_admin' : u.role === 'admin' ? 'admin' : 'student',
      passwordHash: u.password_hash,
      ...(u.encrypted_password ? { encryptedPassword: u.encrypted_password } : {}),
      ...(u.recovery_pin_hash ? { recoveryPinHash: u.recovery_pin_hash } : {}),
      ...(typeof u.recovery_failed_attempts === 'number' && u.recovery_failed_attempts > 0
        ? { recoveryFailedAttempts: u.recovery_failed_attempts }
        : {}),
      ...(u.recovery_locked_until ? { recoveryLockedUntil: u.recovery_locked_until } : {}),
      createdAt: u.created_at,
    })),
    profiles: profilesRes.rows.map((r) => r.data),
    programs: programsRes.rows.map((r) => r.data),
    modules: modulesRes.rows.map((r) => r.data),
    lessons: lessonsRes.rows.map((r) => r.data),
    resources: resourcesRes.rows.map((r) => r.data),
    lessonProgress: lessonProgressRes.rows.map((r) => r.data),
    lessonNotes: lessonNotesRes.rows.map((r) => r.data),
    assignments: assignmentsRes.rows.map((r) => r.data),
    assignmentFiles: assignmentFilesRes.rows.map((r) => r.data),
    assignmentSubmissions: assignmentSubmissionsRes.rows.map((r) => r.data),
    evaluations: evaluationsRes.rows.map((r) => r.data),
    projects: projectsRes.rows.map((r) => r.data),
    projectSubmissions: projectSubmissionsRes.rows.map((r) => r.data),
    quizzes: quizzesRes.rows.map((r) => r.data),
    quizQuestions: quizQuestionsRes.rows.map((r) => r.data),
    quizAttempts: quizAttemptsRes.rows.map((r) => r.data),
    announcements: announcementsRes.rows.map((r) => r.data),
    certificates: certificatesRes.rows.map((r) => r.data),
    leaderboard: leaderboardRes.rows.map((r) => r.data),
    passwordResetRequests: passwordResetsRes.rows.map((r) => r.data),
    recoveryLockouts: lockoutsRes.rows[0]?.value || {},
    meta: metaRes.rows[0]?.value || {
      version: 1,
      curriculumSeeded: programsRes.rows.length > 0,
    },
  };

  lastSectionHashes = computeSnapshotHashes(snapshot);
  return snapshot;
}

type JsonCollectionTable =
  | 'portal_programs'
  | 'portal_modules'
  | 'portal_lessons'
  | 'portal_resources'
  | 'portal_assignments'
  | 'portal_assignment_files'
  | 'portal_projects'
  | 'portal_quizzes'
  | 'portal_announcements';

async function syncSimpleJsonTable<T extends { id: string }>(
  client: PoolClient,
  table: JsonCollectionTable,
  items: T[]
): Promise<void> {
  if (items.length === 0) {
    await client.query(`DELETE FROM ${table}`);
    return;
  }
  const ids = items.map((item) => item.id);
  const payloads = items.map((item) => JSON.stringify(item));
  await client.query(
    `INSERT INTO ${table} (id, data, updated_at)
     SELECT t.id, t.data, NOW()
     FROM UNNEST($1::text[], $2::jsonb[]) AS t(id, data)
     ON CONFLICT (id) DO UPDATE SET
       data = EXCLUDED.data,
       updated_at = NOW()`,
    [ids, payloads]
  );
  await client.query(`DELETE FROM ${table} WHERE NOT (id = ANY($1::text[]))`, [ids]);
}

function computeSnapshotHashes(state: PostgresPortalStateSnapshot): Record<string, string> {
  return {
    meta: hashSerialized(JSON.stringify(state.meta)),
    users: hashSerialized(JSON.stringify(state.users)),
    profiles: hashSerialized(JSON.stringify(state.profiles)),
    programs: hashSerialized(JSON.stringify(state.programs)),
    modules: hashSerialized(JSON.stringify(state.modules)),
    lessons: hashSerialized(JSON.stringify(state.lessons)),
    resources: hashSerialized(JSON.stringify(state.resources)),
    lessonProgress: hashSerialized(JSON.stringify(state.lessonProgress)),
    lessonNotes: hashSerialized(JSON.stringify(state.lessonNotes)),
    assignments: hashSerialized(JSON.stringify(state.assignments)),
    assignmentFiles: hashSerialized(JSON.stringify(state.assignmentFiles)),
    assignmentSubmissions: hashSerialized(JSON.stringify(state.assignmentSubmissions)),
    evaluations: hashSerialized(JSON.stringify(state.evaluations)),
    projects: hashSerialized(JSON.stringify(state.projects)),
    projectSubmissions: hashSerialized(JSON.stringify(state.projectSubmissions)),
    quizzes: hashSerialized(JSON.stringify(state.quizzes)),
    quizQuestions: hashSerialized(JSON.stringify(state.quizQuestions)),
    quizAttempts: hashSerialized(JSON.stringify(state.quizAttempts)),
    announcements: hashSerialized(JSON.stringify(state.announcements)),
    certificates: hashSerialized(JSON.stringify(state.certificates)),
    leaderboard: hashSerialized(JSON.stringify(state.leaderboard)),
    passwordResetRequests: hashSerialized(JSON.stringify(state.passwordResetRequests)),
    recoveryLockouts: hashSerialized(JSON.stringify(state.recoveryLockouts || {})),
  };
}

async function writeStateDeltaToPostgres(state: PostgresPortalStateSnapshot): Promise<void> {
  const nextHashes = computeSnapshotHashes(state);
  const changed = (key: string) => nextHashes[key] !== lastSectionHashes[key];

  const hasChanges = Object.keys(nextHashes).some(changed);
  if (!hasChanges) return;

  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    if (changed('meta')) {
      await client.query(
        `INSERT INTO portal_meta (key, value, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        ['portal_seed_meta', JSON.stringify(state.meta)]
      );
    }

    if (changed('recoveryLockouts')) {
      await client.query(
        `INSERT INTO portal_meta (key, value, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        ['recovery_lockouts', JSON.stringify(state.recoveryLockouts || {})]
      );
    }

    if (changed('users')) {
      if (state.users.length === 0) {
        await client.query(`DELETE FROM portal_users`);
      } else {
        await client.query(
          `INSERT INTO portal_users (uid, email, role, password_hash, encrypted_password, recovery_pin_hash, recovery_failed_attempts, recovery_locked_until, created_at)
           SELECT * FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::integer[], $8::text[], $9::text[])
           ON CONFLICT (uid) DO UPDATE SET
             email = EXCLUDED.email,
             role = EXCLUDED.role,
             password_hash = EXCLUDED.password_hash,
             encrypted_password = EXCLUDED.encrypted_password,
             recovery_pin_hash = EXCLUDED.recovery_pin_hash,
             recovery_failed_attempts = EXCLUDED.recovery_failed_attempts,
             recovery_locked_until = EXCLUDED.recovery_locked_until`,
          [
            state.users.map((u) => u.uid),
            state.users.map((u) => u.email),
            state.users.map((u) => u.role),
            state.users.map((u) => u.passwordHash),
            state.users.map((u) => u.encryptedPassword ?? null),
            state.users.map((u) => u.recoveryPinHash ?? null),
            state.users.map((u) => Number(u.recoveryFailedAttempts) || 0),
            state.users.map((u) => u.recoveryLockedUntil ?? null),
            state.users.map((u) => u.createdAt),
          ]
        );
        await client.query(`DELETE FROM portal_users WHERE NOT (uid = ANY($1::text[]))`, [
          state.users.map((u) => u.uid),
        ]);
      }
    }

    if (changed('profiles')) {
      if (state.profiles.length === 0) {
        await client.query(`DELETE FROM portal_profiles`);
      } else {
        await client.query(
          `INSERT INTO portal_profiles (id, uid, email, full_name, role, internship_status, data, updated_at)
           SELECT * FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::jsonb[], $8::text[])
           ON CONFLICT (id) DO UPDATE SET
             email = EXCLUDED.email,
             full_name = EXCLUDED.full_name,
             role = EXCLUDED.role,
             internship_status = EXCLUDED.internship_status,
             data = EXCLUDED.data,
             updated_at = EXCLUDED.updated_at`,
          [
            state.profiles.map((p) => p.id),
            state.profiles.map((p) => p.uid),
            state.profiles.map((p) => p.email),
            state.profiles.map((p) => p.fullName),
            state.profiles.map((p) => p.role),
            state.profiles.map((p) => p.internshipStatus),
            state.profiles.map((p) => JSON.stringify(p)),
            state.profiles.map((p) => p.updatedAt),
          ]
        );
        await client.query(`DELETE FROM portal_profiles WHERE NOT (id = ANY($1::text[]))`, [
          state.profiles.map((p) => p.id),
        ]);
      }
    }

    if (changed('programs')) await syncSimpleJsonTable(client, 'portal_programs', state.programs);
    if (changed('modules')) await syncSimpleJsonTable(client, 'portal_modules', state.modules);
    if (changed('lessons')) await syncSimpleJsonTable(client, 'portal_lessons', state.lessons);
    if (changed('resources')) await syncSimpleJsonTable(client, 'portal_resources', state.resources);
    if (changed('assignments')) await syncSimpleJsonTable(client, 'portal_assignments', state.assignments);
    if (changed('assignmentFiles')) await syncSimpleJsonTable(client, 'portal_assignment_files', state.assignmentFiles);
    if (changed('projects')) await syncSimpleJsonTable(client, 'portal_projects', state.projects);
    if (changed('quizzes')) await syncSimpleJsonTable(client, 'portal_quizzes', state.quizzes);
    if (changed('announcements')) await syncSimpleJsonTable(client, 'portal_announcements', state.announcements);

    if (changed('lessonProgress')) {
      if (state.lessonProgress.length === 0) {
        await client.query(`DELETE FROM portal_lesson_progress`);
      } else {
        await client.query(
          `INSERT INTO portal_lesson_progress (id, student_uid, lesson_id, data, updated_at)
           SELECT t.id, t.student_uid, t.lesson_id, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::text[], $4::jsonb[]) AS t(id, student_uid, lesson_id, data)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.lessonProgress.map((lp) => lp.id),
            state.lessonProgress.map((lp) => lp.studentUid),
            state.lessonProgress.map((lp) => lp.lessonId),
            state.lessonProgress.map((lp) => JSON.stringify(lp)),
          ]
        );
        await client.query(`DELETE FROM portal_lesson_progress WHERE NOT (id = ANY($1::text[]))`, [
          state.lessonProgress.map((lp) => lp.id),
        ]);
      }
    }

    if (changed('lessonNotes')) {
      if (state.lessonNotes.length === 0) {
        await client.query(`DELETE FROM portal_lesson_notes`);
      } else {
        await client.query(
          `INSERT INTO portal_lesson_notes (id, student_uid, lesson_id, module_id, data, updated_at)
           SELECT t.id, t.student_uid, t.lesson_id, t.module_id, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[], $5::jsonb[]) AS t(id, student_uid, lesson_id, module_id, data)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.lessonNotes.map((ln) => ln.id),
            state.lessonNotes.map((ln) => ln.studentUid),
            state.lessonNotes.map((ln) => ln.lessonId),
            state.lessonNotes.map((ln) => ln.moduleId),
            state.lessonNotes.map((ln) => JSON.stringify(ln)),
          ]
        );
        await client.query(`DELETE FROM portal_lesson_notes WHERE NOT (id = ANY($1::text[]))`, [
          state.lessonNotes.map((ln) => ln.id),
        ]);
      }
    }

    if (changed('assignmentSubmissions')) {
      if (state.assignmentSubmissions.length === 0) {
        await client.query(`DELETE FROM portal_assignment_submissions`);
      } else {
        await client.query(
          `INSERT INTO portal_assignment_submissions (id, assignment_id, student_uid, status, data, updated_at)
           SELECT t.id, t.assignment_id, t.student_uid, t.status, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[], $5::jsonb[]) AS t(id, assignment_id, student_uid, status, data)
           ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.assignmentSubmissions.map((s) => s.id),
            state.assignmentSubmissions.map((s) => s.assignmentId),
            state.assignmentSubmissions.map((s) => s.studentUid),
            state.assignmentSubmissions.map((s) => s.status),
            state.assignmentSubmissions.map((s) => JSON.stringify(s)),
          ]
        );
        await client.query(
          `DELETE FROM portal_assignment_submissions WHERE NOT (id = ANY($1::text[]))`,
          [state.assignmentSubmissions.map((s) => s.id)]
        );
      }
    }

    if (changed('evaluations')) {
      if (state.evaluations.length === 0) {
        await client.query(`DELETE FROM portal_evaluations`);
      } else {
        await client.query(
          `INSERT INTO portal_evaluations (id, student_uid, target_type, data, updated_at)
           SELECT t.id, t.student_uid, t.target_type, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::text[], $4::jsonb[]) AS t(id, student_uid, target_type, data)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.evaluations.map((e) => e.id),
            state.evaluations.map((e) => e.studentUid),
            state.evaluations.map((e) => e.targetType),
            state.evaluations.map((e) => JSON.stringify(e)),
          ]
        );
        await client.query(`DELETE FROM portal_evaluations WHERE NOT (id = ANY($1::text[]))`, [
          state.evaluations.map((e) => e.id),
        ]);
      }
    }

    if (changed('projectSubmissions')) {
      if (state.projectSubmissions.length === 0) {
        await client.query(`DELETE FROM portal_project_submissions`);
      } else {
        await client.query(
          `INSERT INTO portal_project_submissions (id, project_id, student_uid, status, data, updated_at)
           SELECT t.id, t.project_id, t.student_uid, t.status, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[], $5::jsonb[]) AS t(id, project_id, student_uid, status, data)
           ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.projectSubmissions.map((s) => s.id),
            state.projectSubmissions.map((s) => s.projectId),
            state.projectSubmissions.map((s) => s.studentUid),
            state.projectSubmissions.map((s) => s.status),
            state.projectSubmissions.map((s) => JSON.stringify(s)),
          ]
        );
        await client.query(
          `DELETE FROM portal_project_submissions WHERE NOT (id = ANY($1::text[]))`,
          [state.projectSubmissions.map((s) => s.id)]
        );
      }
    }

    if (changed('quizQuestions')) {
      if (state.quizQuestions.length === 0) {
        await client.query(`DELETE FROM portal_quiz_questions`);
      } else {
        await client.query(
          `INSERT INTO portal_quiz_questions (id, quiz_id, data, updated_at)
           SELECT t.id, t.quiz_id, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::jsonb[]) AS t(id, quiz_id, data)
           ON CONFLICT (id) DO UPDATE SET quiz_id = EXCLUDED.quiz_id, data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.quizQuestions.map((qq) => qq.id),
            state.quizQuestions.map((qq) => qq.quizId),
            state.quizQuestions.map((qq) => JSON.stringify(qq)),
          ]
        );
        await client.query(`DELETE FROM portal_quiz_questions WHERE NOT (id = ANY($1::text[]))`, [
          state.quizQuestions.map((qq) => qq.id),
        ]);
      }
    }

    if (changed('quizAttempts')) {
      if (state.quizAttempts.length === 0) {
        await client.query(`DELETE FROM portal_quiz_attempts`);
      } else {
        await client.query(
          `INSERT INTO portal_quiz_attempts (id, quiz_id, student_uid, percentage, passed, data, updated_at)
           SELECT t.id, t.quiz_id, t.student_uid, t.percentage, t.passed, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::text[], $4::integer[], $5::boolean[], $6::jsonb[]) AS t(id, quiz_id, student_uid, percentage, passed, data)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.quizAttempts.map((qa) => qa.id),
            state.quizAttempts.map((qa) => qa.quizId),
            state.quizAttempts.map((qa) => qa.studentUid),
            state.quizAttempts.map((qa) => qa.percentage),
            state.quizAttempts.map((qa) => Boolean(qa.passed)),
            state.quizAttempts.map((qa) => JSON.stringify(qa)),
          ]
        );
        await client.query(`DELETE FROM portal_quiz_attempts WHERE NOT (id = ANY($1::text[]))`, [
          state.quizAttempts.map((qa) => qa.id),
        ]);
      }
    }

    if (changed('certificates')) {
      if (state.certificates.length === 0) {
        await client.query(`DELETE FROM portal_certificates`);
      } else {
        await client.query(
          `INSERT INTO portal_certificates (id, certificate_id, student_uid, status, data, updated_at)
           SELECT t.id, t.certificate_id, t.student_uid, t.status, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::text[], $4::text[], $5::jsonb[]) AS t(id, certificate_id, student_uid, status, data)
           ON CONFLICT (id) DO UPDATE SET status = EXCLUDED.status, data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.certificates.map((c) => c.id),
            state.certificates.map((c) => c.certificateId),
            state.certificates.map((c) => c.studentUid),
            state.certificates.map((c) => c.status),
            state.certificates.map((c) => JSON.stringify(c)),
          ]
        );
        await client.query(`DELETE FROM portal_certificates WHERE NOT (id = ANY($1::text[]))`, [
          state.certificates.map((c) => c.id),
        ]);
      }
    }

    if (changed('leaderboard')) {
      if (state.leaderboard.length === 0) {
        await client.query(`DELETE FROM portal_leaderboard`);
      } else {
        await client.query(
          `INSERT INTO portal_leaderboard (id, student_uid, data, updated_at)
           SELECT t.id, t.student_uid, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::jsonb[]) AS t(id, student_uid, data)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.leaderboard.map((l) => l.id),
            state.leaderboard.map((l) => l.studentUid),
            state.leaderboard.map((l) => JSON.stringify(l)),
          ]
        );
        await client.query(`DELETE FROM portal_leaderboard WHERE NOT (id = ANY($1::text[]))`, [
          state.leaderboard.map((l) => l.id),
        ]);
      }
    }

    if (changed('passwordResetRequests')) {
      if (state.passwordResetRequests.length === 0) {
        await client.query(`DELETE FROM portal_password_resets`);
      } else {
        await client.query(
          `INSERT INTO portal_password_resets (id, uid, data, updated_at)
           SELECT t.id, t.uid, t.data, NOW()
           FROM UNNEST($1::text[], $2::text[], $3::jsonb[]) AS t(id, uid, data)
           ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()`,
          [
            state.passwordResetRequests.map((r) => r.id),
            state.passwordResetRequests.map((r) => r.uid),
            state.passwordResetRequests.map((r) => JSON.stringify(r)),
          ]
        );
        await client.query(`DELETE FROM portal_password_resets WHERE NOT (id = ANY($1::text[]))`, [
          state.passwordResetRequests.map((r) => r.id),
        ]);
      }
    }

    await client.query('COMMIT');
    lastSectionHashes = nextHashes;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('Failed to persist portal state to PostgreSQL:', err instanceof Error ? err.message : err);
    throw new Error('Database persistence error. Please try again.');
  } finally {
    client.release();
  }
}

export function persistPortalStateToPostgres(state: PostgresPortalStateSnapshot): Promise<void> {
  const snapshotCopy = structuredClone(state);
  const run = persistChain.then(() => writeStateDeltaToPostgres(snapshotCopy));
  // Keep chain healthy for subsequent writes even if one write fails
  persistChain = run.catch(() => {});
  return run;
}

export async function checkPostgresHealth(): Promise<boolean> {
  if (!isPostgresConfigured()) return true;
  try {
    const pool = getPool();
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

export async function closePostgresPool(): Promise<void> {
  try {
    await persistChain;
  } catch {
    // Already logged
  }
  if (pgPool) {
    const poolToClose = pgPool;
    pgPool = null;
    await poolToClose.end();
  }
}
