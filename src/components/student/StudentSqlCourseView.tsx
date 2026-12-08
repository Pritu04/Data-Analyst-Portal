import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Clock,
  Database,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  FolderKanban,
  Play,
  RotateCcw,
  Table2,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  Assignment,
  AssignmentFile,
  AssignmentSubmission,
  Evaluation,
  Lesson,
  LessonProgress,
  LessonResource,
  Project,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  SyllabusModule,
} from '../../types/portal';
import {
  SQL_COURSE_MODULES,
  SQL_COURSE_PROGRAM_ID,
  SqlSectionKey,
  getAssignmentIdForSqlModule,
  getQuizIdForSqlModule,
} from '../../lib/sqlCourseData';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';
import { ModuleStepBar } from './ModuleStepBar';

interface StudentSqlCourseViewProps {
  modules: SyllabusModule[];
  lessons: Lesson[];
  resources: LessonResource[];
  lessonProgress: LessonProgress[];
  quizzes: Quiz[];
  quizQuestions: QuizQuestion[];
  quizAttempts: QuizAttempt[];
  assignments: Assignment[];
  assignmentFiles: AssignmentFile[];
  assignmentSubmissions: AssignmentSubmission[];
  evaluations: Evaluation[];
  projects: Project[];
  onToggleLesson: (lesson: Lesson, completed: boolean) => Promise<void>;
  onSubmitAttempt: (params: {
    quizId: string;
    quizTitle: string;
    answers: number[];
    score: number;
    totalPoints: number;
    percentage: number;
    passed: boolean;
    timeSpentSeconds: number;
  }) => Promise<void>;
  onSubmitAssignment: (params: {
    assignmentId: string;
    status: 'In Progress' | 'Submitted';
    fileName: string;
    fileUrl: string;
    fileType: string;
    fileSize: number;
    notes: string;
  }) => Promise<void>;
  onOpenProjects: () => void;
  onBackToDashboard?: () => void;
}

type LessonTab = 'tutorial' | 'lab' | 'quiz' | 'assignment';
type SectionFilter = 'All' | SqlSectionKey;
type SqlRow = Record<string, string | number | null>;

const SQL_TABLES: Record<string, SqlRow[]> = {
  customers: [
    { customer_id: 1, full_name: 'Aarav Mehta', city: 'Mumbai', segment: 'Enterprise', signup_date: '2025-11-10' },
    { customer_id: 2, full_name: 'Sophia Chen', city: 'Singapore', segment: 'Enterprise', signup_date: '2025-12-01' },
    { customer_id: 3, full_name: 'Liam Patel', city: 'Bengaluru', segment: 'Pro', signup_date: '2026-01-12' },
    { customer_id: 4, full_name: 'Nora Williams', city: 'London', segment: 'Standard', signup_date: '2026-01-20' },
    { customer_id: 5, full_name: 'Rohan Verma', city: 'Delhi', segment: 'Pro', signup_date: '2026-02-05' },
  ],
  products: [
    { product_id: 101, product_name: 'CloudSuite Pro', category: 'Software', unit_price: 450.0 },
    { product_id: 102, product_name: 'Analytics Add-On', category: 'Software', unit_price: 240.0 },
    { product_id: 103, product_name: 'ProMonitor 27', category: 'Hardware', unit_price: 320.0 },
    { product_id: 104, product_name: 'USB-C Dock', category: 'Accessories', unit_price: 95.0 },
  ],
  orders: [
    { order_id: 501, customer_id: 1, product_id: 101, order_date: '2026-01-15', quantity: 1, order_total: 450.0, status: 'Completed' },
    { order_id: 502, customer_id: 1, product_id: 102, order_date: '2026-02-18', quantity: 3, order_total: 720.0, status: 'Completed' },
    { order_id: 503, customer_id: 2, product_id: 101, order_date: '2026-02-25', quantity: 2, order_total: 900.0, status: 'Completed' },
    { order_id: 504, customer_id: 3, product_id: 103, order_date: '2026-03-04', quantity: 1, order_total: 320.0, status: 'Completed' },
    { order_id: 505, customer_id: 1, product_id: 104, order_date: '2026-03-19', quantity: 2, order_total: 190.0, status: 'Completed' },
    { order_id: 506, customer_id: 4, product_id: 102, order_date: '2026-04-02', quantity: 2, order_total: 480.0, status: 'Pending' },
    { order_id: 507, customer_id: 5, product_id: 103, order_date: '2026-04-08', quantity: 3, order_total: 960.0, status: 'Completed' },
  ],
};

interface SqlLabPreset {
  id: string;
  label: string;
  query: string;
}

const SQL_LAB_PRESETS: Record<string, SqlLabPreset[]> = {
  sql_mod_01: [
    {
      id: 's1_select',
      label: 'SELECT + Tax Alias',
      query: `SELECT
  order_id,
  customer_id,
  order_total,
  order_total * 0.18 AS estimated_tax
FROM orders
ORDER BY order_total DESC
LIMIT 5;`,
    },
    {
      id: 's1_distinct',
      label: 'DISTINCT Cities',
      query: `SELECT DISTINCT city, segment
FROM customers
ORDER BY city ASC;`,
    },
  ],
  sql_mod_02: [
    {
      id: 's2_where',
      label: 'WHERE + IN + BETWEEN',
      query: `SELECT order_id, order_date, order_total, status
FROM orders
WHERE status = 'Completed'
  AND order_total >= 400
  AND order_date BETWEEN '2026-01-01' AND '2026-03-31'
ORDER BY order_total DESC;`,
    },
    {
      id: 's2_like',
      label: 'LIKE & COALESCE',
      query: `SELECT
  customer_id,
  full_name,
  COALESCE(city, 'Unknown') AS clean_city,
  segment
FROM customers
WHERE segment IN ('Enterprise', 'Pro')
  AND full_name LIKE '%a%';`,
    },
  ],
  sql_mod_03: [
    {
      id: 's3_groupby',
      label: 'GROUP BY + HAVING',
      query: `SELECT
  customer_id,
  COUNT(*) AS order_count,
  SUM(order_total) AS total_spend,
  AVG(order_total) AS avg_order_value
FROM orders
WHERE status = 'Completed'
GROUP BY customer_id
HAVING SUM(order_total) >= 400
ORDER BY total_spend DESC;`,
    },
    {
      id: 's3_case',
      label: 'CASE WHEN Tiers',
      query: `SELECT
  order_id,
  order_total,
  CASE
    WHEN order_total >= 700 THEN 'VIP Order'
    WHEN order_total >= 400 THEN 'Mid-Tier'
    ELSE 'Standard'
  END AS order_tier
FROM orders
ORDER BY order_total DESC;`,
    },
  ],
  sql_mod_04: [
    {
      id: 's4_join',
      label: '3-Table INNER JOIN',
      query: `SELECT
  o.order_id,
  o.order_date,
  c.full_name,
  c.city,
  p.product_name,
  p.category,
  o.order_total
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
INNER JOIN products p ON o.product_id = p.product_id
ORDER BY o.order_date ASC;`,
    },
    {
      id: 's4_left',
      label: 'LEFT JOIN Summary',
      query: `SELECT
  c.full_name,
  c.segment,
  COUNT(o.order_id) AS total_orders,
  SUM(o.order_total) AS total_spend
FROM customers c
LEFT JOIN orders o ON c.customer_id = o.customer_id
GROUP BY c.full_name, c.segment
ORDER BY total_spend DESC;`,
    },
  ],
  sql_mod_05: [
    {
      id: 's5_cte',
      label: 'WITH Customer LTV CTE',
      query: `WITH customer_spend AS (
  SELECT
    customer_id,
    COUNT(*) AS order_count,
    SUM(order_total) AS lifetime_spend
  FROM orders
  WHERE status = 'Completed'
  GROUP BY customer_id
)
SELECT
  c.full_name,
  c.segment,
  cs.order_count,
  cs.lifetime_spend
FROM customers c
INNER JOIN customer_spend cs ON c.customer_id = cs.customer_id
ORDER BY cs.lifetime_spend DESC;`,
    },
    {
      id: 's5_subquery',
      label: 'Above Avg Subquery',
      query: `SELECT order_id, customer_id, order_total
FROM orders
WHERE order_total > (
  SELECT AVG(order_total) FROM orders WHERE status = 'Completed'
)
ORDER BY order_total DESC;`,
    },
  ],
  sql_mod_06: [
    {
      id: 's6_window_rank',
      label: 'ROW_NUMBER & DENSE_RANK',
      query: `SELECT
  order_id,
  customer_id,
  order_date,
  order_total,
  ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY order_date) AS order_seq,
  DENSE_RANK() OVER (ORDER BY order_total DESC) AS overall_rank
FROM orders;`,
    },
    {
      id: 's6_running',
      label: 'Running Customer Spend',
      query: `SELECT
  order_id,
  customer_id,
  order_date,
  order_total,
  SUM(order_total) OVER (PARTITION BY customer_id ORDER BY order_date) AS running_spend
FROM orders
ORDER BY customer_id, order_date;`,
    },
  ],
  sql_mod_07: [
    {
      id: 's7_qa',
      label: 'Data QA & Cleaning',
      query: `SELECT
  o.order_id,
  UPPER(TRIM(c.city)) AS normalized_city,
  o.order_date,
  o.order_total,
  o.status
FROM orders o
INNER JOIN customers c ON o.customer_id = c.customer_id
ORDER BY o.order_date ASC;`,
    },
  ],
  sql_mod_08: [
    {
      id: 's8_case_study',
      label: 'Executive LTV Ranking',
      query: `WITH cust_totals AS (
  SELECT
    c.customer_id,
    c.full_name,
    c.segment,
    COUNT(o.order_id) AS completed_orders,
    SUM(o.order_total) AS lifetime_spend
  FROM customers c
  INNER JOIN orders o ON c.customer_id = o.customer_id
  WHERE o.status = 'Completed'
  GROUP BY c.customer_id, c.full_name, c.segment
)
SELECT
  full_name,
  segment,
  completed_orders,
  lifetime_spend,
  DENSE_RANK() OVER (ORDER BY lifetime_spend DESC) AS ltv_rank
FROM cust_totals
ORDER BY lifetime_spend DESC;`,
    },
  ],
};

// Lightweight client-side SQL evaluator supporting CTEs, JOINs, WHERE, GROUP BY, HAVING, CASE, Window functions, ORDER BY, LIMIT
function splitTopLevel(str: string, delimiter = ','): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote && str[i - 1] !== '\\') inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      current += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth === 0 && str.slice(i, i + delimiter.length).toUpperCase() === delimiter.toUpperCase()) {
      parts.push(current.trim());
      current = '';
      i += delimiter.length - 1;
      continue;
    }
    current += ch;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function stripOuterParens(s: string): string {
  const trimmed = s.trim();
  if (!trimmed.startsWith('(') || !trimmed.endsWith(')')) return trimmed;
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') {
      depth--;
      if (depth === 0 && i < trimmed.length - 1) return trimmed;
    }
  }
  return trimmed.slice(1, -1).trim();
}

function resolveField(row: SqlRow, expr: string): string | number | null {
  const clean = expr.trim();
  if (clean in row) return row[clean];
  if (clean.includes('.')) {
    const [, col] = clean.split('.');
    if (clean in row) return row[clean];
    if (col in row) return row[col];
  }
  const lower = clean.toLowerCase();
  const key = Object.keys(row).find(
    (k) => k.toLowerCase() === lower || k.toLowerCase().endsWith(`.${lower}`)
  );
  return key ? row[key] : null;
}

function parseLiteralOrCol(token: string, row: SqlRow, ctes: Record<string, SqlRow[]>): string | number | null {
  const t = token.trim();
  if (/^NULL$/i.test(t)) return null;
  if (/^'.*'$/.test(t) || /^".*"$/.test(t)) return t.slice(1, -1);
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);

  // Subquery scalar like (SELECT AVG(...) FROM ...)
  if (t.startsWith('(') && t.endsWith(')')) {
    const inner = stripOuterParens(t);
    if (/^SELECT\b/i.test(inner)) {
      const subRes = executeSelectQuery(inner, ctes);
      const firstRow = subRes.rows[0];
      if (!firstRow) return null;
      const firstKey = Object.keys(firstRow)[0];
      return firstKey ? firstRow[firstKey] : null;
    }
  }

  // Functions
  const fnMatch = t.match(/^([A-Za-z_]+)\(([\s\S]*)\)$/);
  if (fnMatch) {
    const fn = fnMatch[1].toUpperCase();
    const args = splitTopLevel(fnMatch[2], ',');
    if (fn === 'COALESCE') {
      for (const a of args) {
        const val = parseLiteralOrCol(a, row, ctes);
        if (val !== null && val !== undefined && val !== '') return val;
      }
      return null;
    }
    if (fn === 'UPPER') return String(parseLiteralOrCol(args[0] || '', row, ctes) ?? '').toUpperCase();
    if (fn === 'LOWER') return String(parseLiteralOrCol(args[0] || '', row, ctes) ?? '').toLowerCase();
    if (fn === 'TRIM') return String(parseLiteralOrCol(args[0] || '', row, ctes) ?? '').trim();
    if (fn === 'ROUND') {
      const n = Number(parseLiteralOrCol(args[0] || '0', row, ctes) ?? 0);
      const d = Number(args[1] || 0);
      const f = Math.pow(10, d);
      return Math.round(n * f) / f;
    }
  }

  // CASE WHEN ... THEN ... ELSE ... END
  if (/^CASE\b/i.test(t) && /\bEND$/i.test(t)) {
    const body = t.replace(/^CASE\s+/i, '').replace(/\s+END$/i, '').trim();
    const elseSplit = body.split(/\s+ELSE\s+/i);
    const whenPart = elseSplit[0];
    const elseExpr = elseSplit[1];
    const whenClauses = whenPart.split(/\s+WHEN\s+/i).filter(Boolean);
    for (const wc of whenClauses) {
      const thenSplit = wc.split(/\s+THEN\s+/i);
      if (thenSplit.length === 2) {
        if (evaluateCondition(thenSplit[0].trim(), row, ctes)) {
          return parseLiteralOrCol(thenSplit[1].trim(), row, ctes);
        }
      }
    }
    return elseExpr ? parseLiteralOrCol(elseExpr.trim(), row, ctes) : null;
  }

  // Arithmetic (+, -, *, /)
  const arithParts = splitArithmetic(t);
  if (arithParts) {
    const l = Number(parseLiteralOrCol(arithParts.left, row, ctes) ?? 0);
    const r = Number(parseLiteralOrCol(arithParts.right, row, ctes) ?? 0);
    if (arithParts.op === '+') return Number((l + r).toFixed(4));
    if (arithParts.op === '-') return Number((l - r).toFixed(4));
    if (arithParts.op === '*') return Number((l * r).toFixed(4));
    if (arithParts.op === '/') return r === 0 ? null : Number((l / r).toFixed(4));
  }

  return resolveField(row, t);
}

function splitArithmetic(expr: string): { left: string; op: string; right: string } | null {
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = expr.length - 1; i >= 0; i--) {
    const ch = expr[i];
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === ')') depth++;
    else if (ch === '(') depth--;
    if (depth === 0 && (ch === '+' || ch === '-' || ch === '*' || ch === '/') && i > 0) {
      return {
        left: expr.slice(0, i).trim(),
        op: ch,
        right: expr.slice(i + 1).trim(),
      };
    }
  }
  return null;
}

function splitLogicalTopLevel(expr: string, keyword: 'AND' | 'OR'): string[] {
  const results: string[] = [];
  let current = '';
  let depth = 0;
  let inQuote: string | null = null;
  let betweenLock = false;

  const upper = expr.toUpperCase();
  for (let i = 0; i < expr.length; i++) {
    const ch = expr[i];
    if (inQuote) {
      current += ch;
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      current += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);

    if (depth === 0) {
      if (/^\s+BETWEEN\s+/i.test(expr.slice(i))) {
        betweenLock = true;
      }
      const pattern = new RegExp(`^\\s+${keyword}\\s+`, 'i');
      const m = expr.slice(i).match(pattern);
      if (m) {
        if (keyword === 'AND' && betweenLock) {
          betweenLock = false;
        } else {
          results.push(current.trim());
          current = '';
          i += m[0].length - 1;
          continue;
        }
      }
    }
    current += ch;
    void upper;
  }
  if (current.trim()) results.push(current.trim());
  return results;
}

function evaluateCondition(condStr: string, row: SqlRow, ctes: Record<string, SqlRow[]>): boolean {
  const s = stripOuterParens(condStr);
  if (!s) return true;

  const orParts = splitLogicalTopLevel(s, 'OR');
  if (orParts.length > 1) {
    return orParts.some((p) => evaluateCondition(p, row, ctes));
  }

  const andParts = splitLogicalTopLevel(s, 'AND');
  if (andParts.length > 1) {
    return andParts.every((p) => evaluateCondition(p, row, ctes));
  }

  const isNullMatch = s.match(/^(.+?)\s+IS\s+(NOT\s+)?NULL$/i);
  if (isNullMatch) {
    const v = parseLiteralOrCol(isNullMatch[1], row, ctes);
    const isNull = v === null || v === undefined || v === '';
    return isNullMatch[2] ? !isNull : isNull;
  }

  const betweenMatch = s.match(/^(.+?)\s+BETWEEN\s+(.+?)\s+AND\s+(.+)$/i);
  if (betweenMatch) {
    const v = parseLiteralOrCol(betweenMatch[1], row, ctes);
    const lo = parseLiteralOrCol(betweenMatch[2], row, ctes);
    const hi = parseLiteralOrCol(betweenMatch[3], row, ctes);
    if (v === null || lo === null || hi === null) return false;
    return v >= lo && v <= hi;
  }

  const inMatch = s.match(/^(.+?)\s+(NOT\s+)?IN\s*\(([\s\S]+)\)$/i);
  if (inMatch) {
    const v = parseLiteralOrCol(inMatch[1], row, ctes);
    const items = splitTopLevel(inMatch[3], ',').map((x) => parseLiteralOrCol(x, row, ctes));
    const found = items.some((it) => String(it).toLowerCase() === String(v).toLowerCase());
    return inMatch[2] ? !found : found;
  }

  const likeMatch = s.match(/^(.+?)\s+(NOT\s+)?LIKE\s+(.+)$/i);
  if (likeMatch) {
    const lhs = String(parseLiteralOrCol(likeMatch[1], row, ctes) ?? '');
    const pat = String(parseLiteralOrCol(likeMatch[3], row, ctes) ?? '');
    const regexStr =
      '^' +
      pat
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/%/g, '.*')
        .replace(/_/g, '.') +
      '$';
    const ok = new RegExp(regexStr, 'i').test(lhs);
    return likeMatch[2] ? !ok : ok;
  }

  const cmpMatch = s.match(/^(.+?)\s*(<>|!=|>=|<=|=|>|<)\s*(.+)$/);
  if (cmpMatch) {
    const lhs = parseLiteralOrCol(cmpMatch[1], row, ctes);
    const op = cmpMatch[2];
    const rhs = parseLiteralOrCol(cmpMatch[3], row, ctes);
    if (lhs === null || rhs === null) return false;
    const ln = Number(lhs);
    const rn = Number(rhs);
    const bothNum = !Number.isNaN(ln) && !Number.isNaN(rn) && lhs !== '' && rhs !== '';
    const a = bothNum ? ln : String(lhs).toLowerCase();
    const b = bothNum ? rn : String(rhs).toLowerCase();
    if (op === '=') return a === b;
    if (op === '!=' || op === '<>') return a !== b;
    if (op === '>') return a > b;
    if (op === '>=') return a >= b;
    if (op === '<') return a < b;
    if (op === '<=') return a <= b;
  }

  return false;
}

function evalAggregate(expr: string, groupRows: SqlRow[], ctes: Record<string, SqlRow[]>): string | number | null {
  const m = expr.trim().match(/^(COUNT|SUM|AVG|MIN|MAX)\(\s*(DISTINCT\s+)?([\s\S]+?)\s*\)$/i);
  if (!m) return parseLiteralOrCol(expr, groupRows[0] || {}, ctes);
  const fn = m[1].toUpperCase();
  const isDistinct = Boolean(m[2]);
  const arg = m[3].trim();

  if (fn === 'COUNT' && arg === '*') return groupRows.length;

  const vals = groupRows
    .map((r) => parseLiteralOrCol(arg, r, ctes))
    .filter((v): v is string | number => v !== null && v !== undefined && v !== '');

  const targetVals = isDistinct ? Array.from(new Set(vals.map(String))) : vals;
  if (fn === 'COUNT') return targetVals.length;
  const nums = vals.map(Number).filter((n) => !Number.isNaN(n));
  if (nums.length === 0) return 0;
  if (fn === 'SUM') return Number(nums.reduce((a, b) => a + b, 0).toFixed(2));
  if (fn === 'AVG') return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
  if (fn === 'MIN') return Math.min(...nums);
  if (fn === 'MAX') return Math.max(...nums);
  return null;
}

function hasAggregate(expr: string): boolean {
  if (/\bOVER\s*\(/i.test(expr)) return false;
  return /\b(COUNT|SUM|AVG|MIN|MAX)\s*\(/i.test(expr);
}

function extractClauseIndices(sql: string) {
  const keywords = ['FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT'] as const;
  const found: { kw: string; idx: number }[] = [];
  let depth = 0;
  let inQuote: string | null = null;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      inQuote = ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    if (depth !== 0) continue;

    for (const kw of keywords) {
      const sub = sql.slice(i);
      const regex = new RegExp(`^${kw.replace(' ', '\\s+')}\\b`, 'i');
      if (regex.test(sub) && (i === 0 || /[\s)]/.test(sql[i - 1]))) {
        found.push({ kw, idx: i });
        break;
      }
    }
  }
  return found;
}

function executeSelectQuery(
  rawSql: string,
  ctes: Record<string, SqlRow[]>
): { headers: string[]; rows: SqlRow[] } {
  const sql = rawSql.trim().replace(/;+$/, '').trim();
  if (!/^SELECT\b/i.test(sql)) {
    throw new Error('Only SELECT / WITH CTE / CREATE VIEW queries are supported in this lab.');
  }

  const clauses = extractClauseIndices(sql);
  const getSection = (kw: string): string => {
    const pos = clauses.findIndex((c) => c.kw === kw);
    if (pos === -1) return '';
    const start = clauses[pos].idx + kw.length;
    const end = pos + 1 < clauses.length ? clauses[pos + 1].idx : sql.length;
    return sql.slice(start, end).trim();
  };

  const firstClauseIdx = clauses.length > 0 ? clauses[0].idx : sql.length;
  let selectPart = sql.slice(6, firstClauseIdx).trim();
  let isDistinct = false;
  if (/^DISTINCT\b/i.test(selectPart)) {
    isDistinct = true;
    selectPart = selectPart.slice(8).trim();
  }

  const fromPart = getSection('FROM');
  if (!fromPart) throw new Error('Missing FROM clause.');

  const getTableRows = (name: string): SqlRow[] => {
    const lower = name.toLowerCase();
    if (ctes[lower]) return ctes[lower];
    if (SQL_TABLES[lower]) return SQL_TABLES[lower];
    throw new Error(`Unknown table or CTE "${name}". Available tables: customers, products, orders.`);
  };

  // Parse FROM + JOINs
  const joinTokens = fromPart.split(/\s+(?=(?:INNER\s+JOIN|LEFT\s+JOIN|JOIN)\b)/i);
  const baseMatch = joinTokens[0].trim().match(/^([A-Za-z_][A-Za-z0-9_]*)(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?$/i);
  if (!baseMatch) throw new Error('Invalid FROM table reference.');
  const baseTableName = baseMatch[1];
  const baseAlias = baseMatch[2] || baseTableName;

  let workingRows: SqlRow[] = getTableRows(baseTableName).map((r) => {
    const prefixed: SqlRow = { ...r };
    for (const [k, v] of Object.entries(r)) {
      prefixed[`${baseAlias}.${k}`] = v;
    }
    return prefixed;
  });

  for (let j = 1; j < joinTokens.length; j++) {
    const jm = joinTokens[j]
      .trim()
      .match(/^(INNER\s+JOIN|LEFT\s+JOIN|JOIN)\s+([A-Za-z_][A-Za-z0-9_]*)(?:\s+(?:AS\s+)?([A-Za-z_][A-Za-z0-9_]*))?\s+ON\s+([\s\S]+)$/i);
    if (!jm) throw new Error(`Invalid JOIN syntax near: ${joinTokens[j]}`);
    const isLeft = /^LEFT/i.test(jm[1]);
    const rightTable = jm[2];
    const rightAlias = jm[3] || rightTable;
    const onExpr = jm[4].trim();
    const rightRows = getTableRows(rightTable);
    const rightCols = Object.keys(rightRows[0] || {});

    const nextRows: SqlRow[] = [];
    for (const lr of workingRows) {
      let matched = false;
      for (const rr of rightRows) {
        const combined: SqlRow = { ...lr };
        for (const [k, v] of Object.entries(rr)) {
          if (!(k in combined)) combined[k] = v;
          combined[`${rightAlias}.${k}`] = v;
        }
        if (evaluateCondition(onExpr, combined, ctes)) {
          matched = true;
          nextRows.push(combined);
        }
      }
      if (isLeft && !matched) {
        const padded: SqlRow = { ...lr };
        for (const col of rightCols) {
          if (!(col in padded)) padded[col] = null;
          padded[`${rightAlias}.${col}`] = null;
        }
        nextRows.push(padded);
      }
    }
    workingRows = nextRows;
  }

  // WHERE
  const wherePart = getSection('WHERE');
  if (wherePart) {
    workingRows = workingRows.filter((r) => evaluateCondition(wherePart, r, ctes));
  }

  // GROUP BY & Aggregates
  const groupPart = getSection('GROUP BY');
  const havingPart = getSection('HAVING');
  const selectColsRaw = splitTopLevel(selectPart, ',');
  const usesAggregates = Boolean(groupPart) || selectColsRaw.some((c) => hasAggregate(c));

  const parsedCols = selectColsRaw.map((raw) => {
    const asMatch = raw.match(/^([\s\S]+?)\s+AS\s+([A-Za-z_][A-Za-z0-9_]*|"[^"]+")$/i);
    if (asMatch) {
      return {
        expr: asMatch[1].trim(),
        alias: asMatch[2].replace(/^"|"$/g, ''),
      };
    }
    const bare = raw.trim();
    const fallbackName = bare.includes('.') ? bare.split('.').pop() || bare : bare;
    return { expr: bare, alias: fallbackName };
  });

  let outputRows: SqlRow[] = [];

  if (usesAggregates) {
    const groupKeys = groupPart ? splitTopLevel(groupPart, ',') : [];
    const groups = new Map<string, SqlRow[]>();
    if (groupKeys.length === 0) {
      groups.set('__all__', workingRows);
    } else {
      for (const r of workingRows) {
        const keyVal = groupKeys.map((gk) => String(parseLiteralOrCol(gk, r, ctes) ?? 'NULL')).join('||');
        const list = groups.get(keyVal) || [];
        list.push(r);
        groups.set(keyVal, list);
      }
    }

    for (const grpRows of groups.values()) {
      if (grpRows.length === 0) continue;
      if (havingPart) {
        const ok = evaluateHaving(havingPart, grpRows, ctes);
        if (!ok) continue;
      }
      const out: SqlRow = {};
      for (const col of parsedCols) {
        if (col.expr === '*') {
          Object.assign(out, grpRows[0]);
        } else {
          out[col.alias] = evalAggregate(col.expr, grpRows, ctes);
        }
      }
      outputRows.push(out);
    }
  } else {
    // Window functions pre-pass
    const windowCols = parsedCols.filter((c) => /\bOVER\s*\(/i.test(c.expr));
    const windowValues = new Map<string, (string | number | null)[]>();

    for (const wc of windowCols) {
      const wm = wc.expr.match(/^([A-Za-z_]+)\(([\s\S]*?)\)\s+OVER\s*\(([\s\S]*)\)$/i);
      if (!wm) continue;
      const wFn = wm[1].toUpperCase();
      const wArg = wm[2].trim();
      const overSpec = wm[3].trim();
      const partMatch = overSpec.match(/PARTITION\s+BY\s+([\s\S]+?)(?=\s+ORDER\s+BY|$)/i);
      const ordMatch = overSpec.match(/ORDER\s+BY\s+([\s\S]+)$/i);

      const partKeys = partMatch ? splitTopLevel(partMatch[1], ',') : [];
      const ordSpecs = ordMatch
        ? splitTopLevel(ordMatch[1], ',').map((o) => {
            const m = o.trim().match(/^(.+?)\s+(ASC|DESC)$/i);
            return m ? { expr: m[1].trim(), desc: m[2].toUpperCase() === 'DESC' } : { expr: o.trim(), desc: false };
          })
        : [];

      const indexed = workingRows.map((r, idx) => ({ r, idx }));
      const partitions = new Map<string, { r: SqlRow; idx: number }[]>();
      for (const item of indexed) {
        const pk = partKeys.length
          ? partKeys.map((k) => String(parseLiteralOrCol(k, item.r, ctes) ?? '')).join('||')
          : '__all__';
        const list = partitions.get(pk) || [];
        list.push(item);
        partitions.set(pk, list);
      }

      const computedArr: (string | number | null)[] = new Array(workingRows.length).fill(null);

      for (const items of partitions.values()) {
        items.sort((a, b) => {
          for (const os of ordSpecs) {
            const va = parseLiteralOrCol(os.expr, a.r, ctes);
            const vb = parseLiteralOrCol(os.expr, b.r, ctes);
            if (va === vb) continue;
            if (va === null) return 1;
            if (vb === null) return -1;
            const cmp = va < vb ? -1 : 1;
            return os.desc ? -cmp : cmp;
          }
          return 0;
        });

        let running = 0;
        let lastKey = '';
        let lastRank = 0;
        let denseRank = 0;

        items.forEach((item, pos) => {
          const ordValKey = ordSpecs
            .map((os) => String(parseLiteralOrCol(os.expr, item.r, ctes) ?? ''))
            .join('|');

          if (wFn === 'ROW_NUMBER') {
            computedArr[item.idx] = pos + 1;
          } else if (wFn === 'RANK') {
            if (pos === 0 || ordValKey !== lastKey) lastRank = pos + 1;
            lastKey = ordValKey;
            computedArr[item.idx] = lastRank;
          } else if (wFn === 'DENSE_RANK') {
            if (pos === 0 || ordValKey !== lastKey) denseRank += 1;
            lastKey = ordValKey;
            computedArr[item.idx] = denseRank;
          } else if (wFn === 'SUM') {
            running += Number(parseLiteralOrCol(wArg, item.r, ctes) ?? 0);
            computedArr[item.idx] = Number(running.toFixed(2));
          } else if (wFn === 'LAG') {
            computedArr[item.idx] = pos === 0 ? null : parseLiteralOrCol(wArg, items[pos - 1].r, ctes);
          }
        });
      }
      windowValues.set(wc.alias, computedArr);
    }

    outputRows = workingRows.map((row, rowIdx) => {
      const out: SqlRow = {};
      for (const col of parsedCols) {
        if (col.expr === '*') {
          for (const [k, v] of Object.entries(row)) {
            if (!k.includes('.')) out[k] = v;
          }
        } else if (windowValues.has(col.alias)) {
          out[col.alias] = windowValues.get(col.alias)![rowIdx];
        } else {
          out[col.alias] = parseLiteralOrCol(col.expr, row, ctes);
        }
      }
      return out;
    });
  }

  // DISTINCT
  if (isDistinct) {
    const seen = new Set<string>();
    outputRows = outputRows.filter((r) => {
      const sig = JSON.stringify(r);
      if (seen.has(sig)) return false;
      seen.add(sig);
      return true;
    });
  }

  // ORDER BY
  const orderPart = getSection('ORDER BY');
  if (orderPart) {
    const ordSpecs = splitTopLevel(orderPart, ',').map((o) => {
      const m = o.trim().match(/^(.+?)\s+(ASC|DESC)$/i);
      return m ? { expr: m[1].trim(), desc: m[2].toUpperCase() === 'DESC' } : { expr: o.trim(), desc: false };
    });
    outputRows.sort((a, b) => {
      for (const os of ordSpecs) {
        const va = resolveField(a, os.expr) ?? parseLiteralOrCol(os.expr, a, ctes);
        const vb = resolveField(b, os.expr) ?? parseLiteralOrCol(os.expr, b, ctes);
        if (va === vb) continue;
        if (va === null) return 1;
        if (vb === null) return -1;
        const cmp = va < vb ? -1 : 1;
        return os.desc ? -cmp : cmp;
      }
      return 0;
    });
  }

  // LIMIT
  const limitPart = getSection('LIMIT');
  if (limitPart) {
    const lim = parseInt(limitPart, 10);
    if (!Number.isNaN(lim) && lim >= 0) {
      outputRows = outputRows.slice(0, lim);
    }
  }

  const headers =
    parsedCols.some((c) => c.expr === '*') && outputRows[0]
      ? Object.keys(outputRows[0])
      : parsedCols.map((c) => c.alias);

  return { headers, rows: outputRows };
}

function evaluateHaving(havingStr: string, grpRows: SqlRow[], ctes: Record<string, SqlRow[]>): boolean {
  const cmp = havingStr.trim().match(/^(.+?)\s*(>=|<=|<>|!=|=|>|<)\s*(.+)$/);
  if (!cmp) return true;
  const lhs = Number(evalAggregate(cmp[1], grpRows, ctes) ?? 0);
  const rhs = Number(parseLiteralOrCol(cmp[3], grpRows[0] || {}, ctes) ?? 0);
  const op = cmp[2];
  if (op === '>=') return lhs >= rhs;
  if (op === '<=') return lhs <= rhs;
  if (op === '>') return lhs > rhs;
  if (op === '<') return lhs < rhs;
  if (op === '=') return lhs === rhs;
  if (op === '!=' || op === '<>') return lhs !== rhs;
  return true;
}

function runSqlQuerySimulation(rawInput: string): {
  status: 'ok' | 'error';
  message: string;
  headers?: string[];
  rows?: SqlRow[];
} {
  const cleaned = rawInput
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .trim();

  if (!cleaned) {
    return { status: 'error', message: 'SQL editor is empty. Enter a SELECT or WITH query.' };
  }

  try {
    let queryBody = cleaned;
    let viewNotice = '';

    const viewMatch = queryBody.match(/^CREATE\s+(?:OR\s+REPLACE\s+)?VIEW\s+([A-Za-z_][A-Za-z0-9_]*)\s+AS\s+([\s\S]+)$/i);
    if (viewMatch) {
      viewNotice = `View "${viewMatch[1]}" compiled · `;
      queryBody = viewMatch[2].trim();
    }

    const ctes: Record<string, SqlRow[]> = {};
    if (/^WITH\b/i.test(queryBody)) {
      let rest = queryBody.slice(4).trim();
      while (true) {
        const cteHead = rest.match(/^([A-Za-z_][A-Za-z0-9_]*)\s+AS\s*\(/i);
        if (!cteHead) break;
        const cteName = cteHead[1].toLowerCase();
        const openIdx = rest.indexOf('(');
        let depth = 0;
        let closeIdx = -1;
        let inQ: string | null = null;
        for (let i = openIdx; i < rest.length; i++) {
          const ch = rest[i];
          if (inQ) {
            if (ch === inQ) inQ = null;
            continue;
          }
          if (ch === "'" || ch === '"') {
            inQ = ch;
            continue;
          }
          if (ch === '(') depth++;
          else if (ch === ')') {
            depth--;
            if (depth === 0) {
              closeIdx = i;
              break;
            }
          }
        }
        if (closeIdx === -1) throw new Error('Unclosed parenthesis in WITH CTE block.');
        const cteSql = rest.slice(openIdx + 1, closeIdx).trim();
        const cteResult = executeSelectQuery(cteSql, ctes);
        ctes[cteName] = cteResult.rows;
        rest = rest.slice(closeIdx + 1).trim();
        if (rest.startsWith(',')) {
          rest = rest.slice(1).trim();
        } else {
          break;
        }
      }
      queryBody = rest;
    }

    const res = executeSelectQuery(queryBody, ctes);
    return {
      status: 'ok',
      message: `${viewNotice}Query executed successfully · ${res.rows.length} row(s) returned.`,
      headers: res.headers,
      rows: res.rows,
    };
  } catch (err) {
    return {
      status: 'error',
      message: err instanceof Error ? err.message : 'Unable to execute SQL query.',
    };
  }
}

export function StudentSqlCourseView({
  modules: allModules,
  lessons: allLessons,
  resources: allResources,
  lessonProgress,
  quizzes,
  quizQuestions,
  quizAttempts,
  assignments,
  assignmentFiles,
  assignmentSubmissions,
  evaluations,
  projects,
  onToggleLesson,
  onSubmitAttempt,
  onSubmitAssignment,
  onOpenProjects,
  onBackToDashboard,
}: StudentSqlCourseViewProps) {
  const sqlModules = useMemo(
    () =>
      allModules
        .filter((m) => m.programId === SQL_COURSE_PROGRAM_ID || m.id.startsWith('sql_mod_'))
        .sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber),
    [allModules]
  );

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('All');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    sqlModules[0]?.id || 'sql_mod_01'
  );
  const [activeTab, setActiveTab] = useState<LessonTab>('tutorial');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [showObjectives, setShowObjectives] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  // SQL Runner state
  const [sqlInput, setSqlInput] = useState(SQL_LAB_PRESETS.sql_mod_01[0].query);
  const [sqlResult, setSqlResult] = useState(() =>
    runSqlQuerySimulation(SQL_LAB_PRESETS.sql_mod_01[0].query)
  );
  const [previewTable, setPreviewTable] = useState<'customers' | 'orders' | 'products'>('orders');

  // Quiz state
  const [quizStarted, setQuizStarted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submittingQuiz, setSubmittingQuiz] = useState(false);
  const [justSubmittedQuizId, setJustSubmittedQuizId] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  // Assignment state
  const [file, setFile] = useState<File | null>(null);
  const [notes, setNotes] = useState('');
  const [uploadingAssignment, setUploadingAssignment] = useState(false);
  const [asgnNotice, setAsgnNotice] = useState('');

  useEffect(() => {
    if (sqlModules.length > 0 && !sqlModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(sqlModules[0].id);
    }
  }, [sqlModules, selectedModuleId]);

  const activeModule = sqlModules.find((m) => m.id === selectedModuleId) || sqlModules[0];
  const activeMeta = useMemo(
    () => SQL_COURSE_MODULES.find((m) => m.id === activeModule?.id),
    [activeModule]
  );

  const completedLessonIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const sqlModuleLessonsMap = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    for (const m of sqlModules) {
      map.set(
        m.id,
        allLessons
          .filter((l) => l.moduleId === m.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
      );
    }
    return map;
  }, [sqlModules, allLessons]);

  const totalSqlLessons = useMemo(() => {
    const modIds = new Set(sqlModules.map((m) => m.id));
    return allLessons.filter((l) => modIds.has(l.moduleId));
  }, [sqlModules, allLessons]);

  const completedSqlLessonsCount = totalSqlLessons.filter((l) =>
    completedLessonIds.has(l.id)
  ).length;

  const completedSqlModulesCount = sqlModules.filter((m) => {
    const modLessons = sqlModuleLessonsMap.get(m.id) || [];
    return modLessons.length > 0 && modLessons.every((l) => completedLessonIds.has(l.id));
  }).length;

  const overallCoursePct =
    totalSqlLessons.length > 0
      ? Math.round((completedSqlLessonsCount / totalSqlLessons.length) * 100)
      : 0;

  const moduleLessons = activeModule ? sqlModuleLessonsMap.get(activeModule.id) || [] : [];
  const activeLesson =
    moduleLessons.find((l) => l.id === selectedLessonId) || moduleLessons[0];

  const moduleResources = useMemo(
    () => (activeModule ? allResources.filter((r) => r.moduleId === activeModule.id) : []),
    [allResources, activeModule]
  );

  const linkedQuiz = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getQuizIdForSqlModule(activeModule.id);
    return (
      quizzes.find((q) => q.id === expectedId) ||
      quizzes.find((q) => q.moduleId === activeModule.id)
    );
  }, [activeModule, quizzes]);

  const linkedQuestions = useMemo(
    () =>
      linkedQuiz
        ? quizQuestions
            .filter((qq) => qq.quizId === linkedQuiz.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [linkedQuiz, quizQuestions]
  );

  const linkedQuizAttempts = useMemo(
    () => (linkedQuiz ? quizAttempts.filter((qa) => qa.quizId === linkedQuiz.id) : []),
    [linkedQuiz, quizAttempts]
  );

  const bestQuizAttempt = useMemo(() => {
    if (linkedQuizAttempts.length === 0) return undefined;
    return [...linkedQuizAttempts].sort((a, b) => b.percentage - a.percentage)[0];
  }, [linkedQuizAttempts]);

  const linkedAssignment = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getAssignmentIdForSqlModule(activeModule.id);
    return (
      assignments.find((a) => a.id === expectedId) ||
      assignments.find((a) => a.moduleId === activeModule.id)
    );
  }, [activeModule, assignments]);

  const linkedAssignmentFiles = useMemo(
    () =>
      linkedAssignment
        ? assignmentFiles.filter((af) => af.assignmentId === linkedAssignment.id)
        : [],
    [linkedAssignment, assignmentFiles]
  );

  const linkedSubmission = useMemo(
    () =>
      linkedAssignment
        ? assignmentSubmissions.find((s) => s.assignmentId === linkedAssignment.id)
        : undefined,
    [linkedAssignment, assignmentSubmissions]
  );

  const linkedEvaluation = useMemo(
    () =>
      linkedSubmission
        ? evaluations.find((e) => e.submissionId === linkedSubmission.id)
        : undefined,
    [linkedSubmission, evaluations]
  );

  const sqlProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.id.startsWith('proj_sql_') ||
          p.tools.some((t) => t.toLowerCase().includes('sql'))
      ),
    [projects]
  );

  const presets = useMemo(
    () => SQL_LAB_PRESETS[activeModule?.id || 'sql_mod_01'] || SQL_LAB_PRESETS.sql_mod_01,
    [activeModule]
  );

  useEffect(() => {
    setSelectedLessonId('');
    setQuizStarted(false);
    setAnswers({});
    setJustSubmittedQuizId(null);
    setAsgnNotice('');
    setNotes('');
    setFile(null);
    const firstPreset = presets[0];
    if (firstPreset) {
      setSqlInput(firstPreset.query);
      setSqlResult(runSqlQuerySimulation(firstPreset.query));
    }
  }, [activeModule?.id, presets]);

  useEffect(() => {
    if (!quizStarted || !linkedQuiz) return;
    timerRef.current = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (timerRef.current) window.clearInterval(timerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [quizStarted, linkedQuiz?.id]);

  const filteredModules = useMemo(() => {
    if (sectionFilter === 'All') return sqlModules;
    const allowedIds = new Set(
      SQL_COURSE_MODULES.filter((m) => m.sectionName === sectionFilter).map((m) => m.id)
    );
    return sqlModules.filter((m) => allowedIds.has(m.id));
  }, [sqlModules, sectionFilter]);

  const handleToggle = async (lesson: Lesson) => {
    setActionError('');
    setTogglingId(lesson.id);
    try {
      await onToggleLesson(lesson, !completedLessonIds.has(lesson.id));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to update lesson status.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleStartQuiz = () => {
    if (!linkedQuiz) return;
    setAnswers({});
    setJustSubmittedQuizId(null);
    setSecondsLeft((linkedQuiz.durationMinutes || 12) * 60);
    setQuizStarted(true);
  };

  const handleSubmitQuiz = async () => {
    if (!linkedQuiz || linkedQuestions.length === 0) return;
    setSubmittingQuiz(true);
    setActionError('');
    try {
      let score = 0;
      let totalPoints = 0;
      const answerList: number[] = [];
      linkedQuestions.forEach((q) => {
        const chosen = answers[q.id] ?? -1;
        answerList.push(chosen);
        totalPoints += q.points;
        if (chosen === q.correctIndex) score += q.points;
      });
      const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
      const passed = percentage >= (linkedQuiz.passingPercentage || 70);
      const timeSpentSeconds = Math.max(
        1,
        (linkedQuiz.durationMinutes || 12) * 60 - secondsLeft
      );
      await onSubmitAttempt({
        quizId: linkedQuiz.id,
        quizTitle: linkedQuiz.title,
        answers: answerList,
        score,
        totalPoints,
        percentage,
        passed,
        timeSpentSeconds,
      });
      setQuizStarted(false);
      setJustSubmittedQuizId(linkedQuiz.id);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to submit quiz attempt.');
    } finally {
      setSubmittingQuiz(false);
    }
  };

  const handleUploadAssignment = async (status: 'In Progress' | 'Submitted') => {
    if (!linkedAssignment) return;
    setUploadingAssignment(true);
    setAsgnNotice('');
    setActionError('');
    try {
      let fileUrl = linkedSubmission?.fileUrl || '';
      let fileName = linkedSubmission?.fileName || 'sql_solution_queries.sql';
      let fileType = linkedSubmission?.fileType || 'SQL';
      let fileSize = linkedSubmission?.fileSize || 0;

      if (file) {
        const uploaded = await uploadPortalFile(file);
        fileUrl = uploaded.fileUrl;
        fileName = uploaded.fileName;
        fileType = uploaded.fileType;
        fileSize = uploaded.fileSize;
      } else if (!fileUrl && notes.trim()) {
        fileUrl = 'inline://sql-notes';
      }

      if (!fileUrl && status === 'Submitted') {
        setActionError('Please upload your .sql script or add query notes before submitting.');
        return;
      }

      await onSubmitAssignment({
        assignmentId: linkedAssignment.id,
        status,
        fileName,
        fileUrl,
        fileType,
        fileSize,
        notes: notes.trim() || linkedSubmission?.notes || '',
      });
      setFile(null);
      setAsgnNotice(
        status === 'Submitted'
          ? 'SQL assignment submitted for mentor review.'
          : 'Draft progress saved.'
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save assignment submission.');
    } finally {
      setUploadingAssignment(false);
    }
  };

  if (sqlModules.length === 0) {
    return (
      <EmptyState
        icon={Database}
        title="SQL Track Not Loaded"
        description="Your SQL for Data Analytics modules are being synchronized."
      />
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const previewRows = SQL_TABLES[previewTable];
  const previewCols = Object.keys(previewRows[0] || {});

  return (
    <div className="space-y-6">
      {/* Course Header Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-indigo-700 mb-1.5">
              <Database className="w-4 h-4" />
              SQL FOR DATA ANALYTICS · 2 WEEKS (14 DAYS) · 8 MODULES
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Relational SQL, Joins, CTEs &amp; Window Functions
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Write and execute real SQL queries against multi-table retail &amp; customer datasets,
              master GROUP BY, Joins, CTEs, and Window Functions, and complete 4 portfolio projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/sql-retail-schema', 'retail_analytics_schema.sql')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Retail Schema (.sql)
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/sql-customer-orders', 'customer_orders_schema_and_seed.sql')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Customer Orders (.sql)
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/sql-cheatsheet', 'sql_analyst_query_reference.txt')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              SQL Cheat Sheet
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
              <span className="font-medium">
                Track Completion ({completedSqlLessonsCount}/{totalSqlLessons.length} lessons ·{' '}
                {completedSqlModulesCount}/{sqlModules.length} modules)
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {overallCoursePct}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-600 rounded-full transition-all"
                style={{ width: `${overallCoursePct}%` }}
              />
            </div>
          </div>

          <div className="flex items-center justify-start md:justify-end gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <span className="text-xs text-slate-600">
              Pace: <strong className="text-slate-900">~4 modules / week</strong>
            </span>
          </div>
        </div>
      </section>

      {actionError && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
          {actionError}
        </div>
      )}

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Module Navigation Sidebar */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap gap-1.5 pb-3 border-b border-slate-100">
            {(
              [
                'All',
                'SQL Foundations',
                'Filtering & Joins',
                'CTEs & Window Functions',
                'Views, Optimization & Case Studies',
              ] as SectionFilter[]
            ).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                  sectionFilter === sec
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {filteredModules.map((mod) => {
              const modLessons = sqlModuleLessonsMap.get(mod.id) || [];
              const doneCount = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
              const allDone = modLessons.length > 0 && doneCount === modLessons.length;
              const isSelected = mod.id === activeModule?.id;
              const meta = SQL_COURSE_MODULES.find((m) => m.id === mod.id);

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-indigo-50/70 border-indigo-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                    <span>
                      MODULE {mod.weekNumber} · {meta?.sectionName || 'SQL'}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      {allDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Circle className="w-3.5 h-3.5 text-slate-300" />
                      )}
                      {doneCount}/{modLessons.length}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-1 line-clamp-2">
                    {mod.title.replace(/^Module \d+:\s*/, '')}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Active Module Workspace */}
        <div className="lg:col-span-8 space-y-5">
          {activeModule && (
            <>
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-indigo-700 font-semibold">
                      MODULE {activeModule.weekNumber} OF {sqlModules.length} ·{' '}
                      {activeMeta?.sectionName || 'SQL Analytics'}
                    </div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900 mt-1">
                      {activeModule.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowObjectives(!showObjectives)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                  >
                    Learning Objectives
                    {showObjectives ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>

                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {activeModule.description}
                </p>

                {showObjectives && (
                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-slate-800 mb-1.5">
                        Key Learning Outcomes
                      </div>
                      <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                        {activeModule.objectives.map((obj, idx) => (
                          <li key={idx}>{obj}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-3.5">
                      <div className="text-xs font-semibold text-indigo-900 flex items-center gap-1.5 mb-1">
                        <Wrench className="w-3.5 h-3.5" />
                        Module Practical Exercise
                      </div>
                      <p className="text-xs text-indigo-800 leading-relaxed">
                        {activeModule.practicalExercise}
                      </p>
                    </div>
                  </div>
                )}

                {/* 4-Tab Switcher */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap gap-2">
                  {(
                    [
                      { id: 'tutorial', label: 'Written Tutorial', icon: BookOpen },
                      { id: 'lab', label: 'Interactive SQL Runner', icon: Terminal },
                      { id: 'quiz', label: 'Module Quiz', icon: ClipboardCheck },
                      { id: 'assignment', label: 'Lab Assignment', icon: FileUp },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                          active
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TAB 1: WRITTEN TUTORIAL */}
              {activeTab === 'tutorial' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  {moduleLessons.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {moduleLessons.map((les, idx) => {
                        const done = completedLessonIds.has(les.id);
                        const active = les.id === activeLesson?.id;
                        return (
                          <button
                            key={les.id}
                            type="button"
                            onClick={() => setSelectedLessonId(les.id)}
                            className={`inline-flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
                              active
                                ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Circle className="w-3.5 h-3.5 text-slate-400" />
                            )}
                            Lesson {idx + 1}: {les.title}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {activeLesson && (
                    <div className="space-y-5">
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            {activeLesson.title}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {activeLesson.summary} · {activeLesson.durationMinutes} mins
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={togglingId === activeLesson.id}
                          onClick={() => handleToggle(activeLesson)}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
                            completedLessonIds.has(activeLesson.id)
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {completedLessonIds.has(activeLesson.id)
                            ? 'Completed'
                            : 'Mark Lesson Complete'}
                        </button>
                      </div>

                      <div className="prose prose-sm max-w-none">
                        <LessonMarkdownRenderer content={activeLesson.content} />
                      </div>

                      {moduleResources.length > 0 && (
                        <div className="pt-4 border-t border-slate-100">
                          <div className="text-xs font-semibold text-slate-800 mb-2.5">
                            Module Datasets &amp; SQL Scripts
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {moduleResources.map((res) => (
                              <button
                                key={res.id}
                                type="button"
                                onClick={() => downloadPortalFile(res.fileUrl, res.fileName)}
                                className="flex items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900 truncate">
                                    {res.title}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500 truncate">
                                    {res.resourceType} · {res.fileName}
                                  </div>
                                </div>
                                <Download className="w-4 h-4 text-indigo-600 shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: INTERACTIVE SQL RUNNER */}
              {activeTab === 'lab' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-indigo-600" />
                        Interactive SQL Query Console
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Preloaded tables: <span className="font-mono">customers</span> (5 rows),{' '}
                        <span className="font-mono">orders</span> (7 rows),{' '}
                        <span className="font-mono">products</span> (4 rows).
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {presets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setSqlInput(preset.query);
                            setSqlResult(runSqlQuerySimulation(preset.query));
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium bg-indigo-50 text-indigo-800 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* SQL Query Editor */}
                  <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800">
                      <span className="text-[11px] font-mono text-slate-300">
                        sql_runner&gt; PostgreSQL / ANSI SQL Workbench
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const resetQ = presets[0]?.query || '';
                            setSqlInput(resetQ);
                            setSqlResult(runSqlQuerySimulation(resetQ));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white rounded"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setSqlResult(runSqlQuerySimulation(sqlInput))}
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-md transition-colors"
                        >
                          <Play className="w-3 h-3" />
                          Run Query
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={9}
                      value={sqlInput}
                      onChange={(e) => setSqlInput(e.target.value)}
                      spellCheck={false}
                      className="w-full p-4 bg-slate-950 text-sky-300 font-mono text-xs leading-relaxed focus:outline-none resize-y"
                    />
                  </div>

                  {/* Query Execution Result */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="flex items-center gap-2 text-xs font-mono">
                      {sqlResult.status === 'ok' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span
                        className={
                          sqlResult.status === 'ok'
                            ? 'text-emerald-800 font-semibold'
                            : 'text-rose-700 font-semibold'
                        }
                      >
                        {sqlResult.message}
                      </span>
                    </div>

                    {sqlResult.headers && sqlResult.rows && (
                      <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 text-slate-700 font-mono">
                            <tr>
                              {sqlResult.headers.map((h) => (
                                <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono">
                            {sqlResult.rows.length === 0 ? (
                              <tr>
                                <td
                                  colSpan={sqlResult.headers.length}
                                  className="px-3 py-4 text-center text-slate-500"
                                >
                                  (0 rows matched query conditions)
                                </td>
                              </tr>
                            ) : (
                              sqlResult.rows.map((row, idx) => (
                                <tr key={idx}>
                                  {sqlResult.headers!.map((h) => (
                                    <td
                                      key={h}
                                      className="px-3 py-2 text-slate-700 tabular-nums whitespace-nowrap"
                                    >
                                      {row[h] === null || row[h] === undefined
                                        ? 'NULL'
                                        : String(row[h])}
                                    </td>
                                  ))}
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Interactive Schema Browser */}
                  <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                        <Table2 className="w-4 h-4 text-indigo-600" />
                        Database Schema &amp; Table Preview
                      </div>
                      <div className="flex items-center gap-1.5">
                        {(['orders', 'customers', 'products'] as const).map((tbl) => (
                          <button
                            key={tbl}
                            type="button"
                            onClick={() => setPreviewTable(tbl)}
                            className={`px-2.5 py-1 text-[11px] font-mono font-medium rounded-md ${
                              previewTable === tbl
                                ? 'bg-indigo-600 text-white'
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {tbl} ({SQL_TABLES[tbl].length})
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="overflow-x-auto border border-slate-200 rounded-lg">
                      <table className="w-full text-[11px] text-left font-mono">
                        <thead className="bg-slate-50 text-slate-700">
                          <tr>
                            {previewCols.map((c) => (
                              <th key={c} className="px-3 py-2 font-semibold whitespace-nowrap">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {previewRows.map((r, i) => (
                            <tr key={i}>
                              {previewCols.map((c) => (
                                <td key={c} className="px-3 py-1.5 text-slate-600 whitespace-nowrap">
                                  {String(r[c] ?? 'NULL')}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: MODULE QUIZ */}
              {activeTab === 'quiz' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  {!linkedQuiz ? (
                    <p className="text-xs text-slate-500">No quiz linked to this module yet.</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <h4 className="text-base font-bold text-slate-900">{linkedQuiz.title}</h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {linkedQuiz.description} · {linkedQuestions.length} questions · Pass{' '}
                            {linkedQuiz.passingPercentage}%
                          </p>
                        </div>
                        {bestQuizAttempt && (
                          <StatusTag
                            status={bestQuizAttempt.passed ? 'Completed' : 'Resubmission Required'}
                          />
                        )}
                      </div>

                      {justSubmittedQuizId === linkedQuiz.id && bestQuizAttempt && (
                        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                          Latest Quiz Result: <strong>{bestQuizAttempt.percentage}%</strong> (
                          {bestQuizAttempt.score}/{bestQuizAttempt.totalPoints} pts) —{' '}
                          {bestQuizAttempt.passed ? 'Passed!' : 'Keep practicing and try again.'}
                        </div>
                      )}

                      {!quizStarted ? (
                        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg p-4">
                          <div className="text-xs text-slate-600 space-y-1">
                            <div>
                              Duration:{' '}
                              <strong className="text-slate-900">
                                {linkedQuiz.durationMinutes} minutes
                              </strong>
                            </div>
                            <div>
                              Best Score:{' '}
                              <strong className="text-slate-900 font-mono">
                                {bestQuizAttempt ? `${bestQuizAttempt.percentage}%` : 'Not attempted'}
                              </strong>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={handleStartQuiz}
                            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg"
                          >
                            {linkedQuizAttempts.length > 0 ? 'Retake Quiz' : 'Start Module Quiz'}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div className="flex items-center justify-between text-xs font-mono text-slate-600 bg-slate-50 px-3 py-2 rounded-lg">
                            <span>Questions: {linkedQuestions.length}</span>
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                              <Clock className="w-3.5 h-3.5 text-indigo-600" />
                              {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
                            </span>
                          </div>

                          {linkedQuestions.map((qq, idx) => (
                            <div
                              key={qq.id}
                              className="p-4 rounded-lg border border-slate-200 space-y-2.5"
                            >
                              <div className="text-xs font-semibold text-slate-900">
                                {idx + 1}. {qq.prompt}
                              </div>
                              <div className="space-y-1.5">
                                {qq.options.map((opt, optIdx) => (
                                  <label
                                    key={optIdx}
                                    className={`flex items-center gap-2.5 p-2.5 rounded-md border text-xs cursor-pointer transition-colors ${
                                      answers[qq.id] === optIdx
                                        ? 'border-indigo-500 bg-indigo-50 text-indigo-900'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`sql_quiz_${qq.id}`}
                                      checked={answers[qq.id] === optIdx}
                                      onChange={() =>
                                        setAnswers((prev) => ({ ...prev, [qq.id]: optIdx }))
                                      }
                                    />
                                    <span>{opt}</span>
                                  </label>
                                ))}
                              </div>
                            </div>
                          ))}

                          <button
                            type="button"
                            disabled={submittingQuiz}
                            onClick={handleSubmitQuiz}
                            className="w-full py-2.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg"
                          >
                            {submittingQuiz ? 'Grading Quiz...' : 'Submit Answers'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 4: LAB ASSIGNMENT */}
              {activeTab === 'assignment' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  {!linkedAssignment ? (
                    <p className="text-xs text-slate-500">No assignment linked to this module.</p>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-100">
                        <div>
                          <h4 className="text-base font-bold text-slate-900">
                            {linkedAssignment.title}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Due {linkedAssignment.dueDate} · Max {linkedAssignment.maxMarks} pts
                          </p>
                        </div>
                        <StatusTag status={linkedSubmission?.status || 'Not Started'} />
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed">
                        {linkedAssignment.instructions}
                      </p>

                      {linkedAssignment.tasks.length > 0 && (
                        <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
                          <div className="text-xs font-semibold text-slate-800 mb-2">
                            Checklist Tasks
                          </div>
                          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
                            {linkedAssignment.tasks.map((t, idx) => (
                              <li key={idx}>{t}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {linkedAssignmentFiles.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {linkedAssignmentFiles.map((af) => (
                            <button
                              key={af.id}
                              type="button"
                              onClick={() => downloadPortalFile(af.fileUrl, af.fileName)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md"
                            >
                              <Download className="w-3.5 h-3.5" />
                              {af.fileName}
                            </button>
                          ))}
                        </div>
                      )}

                      {linkedEvaluation && (
                        <div className="p-4 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                          <div className="font-semibold">
                            Mentor Score: {linkedEvaluation.marks}/{linkedEvaluation.maxMarks}
                          </div>
                          <div>{linkedEvaluation.feedback}</div>
                        </div>
                      )}

                      {asgnNotice && (
                        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800">
                          {asgnNotice}
                        </div>
                      )}

                      <div className="space-y-3 pt-2 border-t border-slate-100">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Upload SQL Script (.sql, .txt, .pdf, .csv)
                          </label>
                          <input
                            type="file"
                            accept=".sql,.txt,.pdf,.csv,.json"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            SQL Queries &amp; Analytical Findings
                          </label>
                          <textarea
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder={
                              linkedSubmission?.notes ||
                              'Paste your SQL queries or key business findings...'
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600"
                          />
                        </div>

                        <div className="flex flex-wrap gap-2.5">
                          <button
                            type="button"
                            disabled={uploadingAssignment}
                            onClick={() => handleUploadAssignment('In Progress')}
                            className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            Save Draft
                          </button>
                          <button
                            type="button"
                            disabled={uploadingAssignment}
                            onClick={() => handleUploadAssignment('Submitted')}
                            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 rounded-lg"
                          >
                            {uploadingAssignment ? 'Submitting...' : 'Submit Assignment'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Linked SQL Portfolio Projects */}
              {sqlProjects.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <FolderKanban className="w-4 h-4 text-indigo-600" />
                        SQL Portfolio Projects ({sqlProjects.length})
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Apply Joins, CTEs, and Window Functions to real business datasets.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenProjects}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                    >
                      Open Projects Tab
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {sqlProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="p-4 rounded-lg border border-slate-200 flex flex-col justify-between gap-2"
                      >
                        <div>
                          <div className="text-xs font-semibold text-slate-900">{proj.title}</div>
                          <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                            {proj.description}
                          </p>
                        </div>
                        <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                          <span>Due {proj.dueDate}</span>
                          <button
                            type="button"
                            onClick={onOpenProjects}
                            className="inline-flex items-center gap-1 font-semibold text-indigo-600 hover:text-indigo-700"
                          >
                            Submit
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <ModuleStepBar
                modules={sqlModules}
                activeModuleId={activeModule.id}
                accentColor="indigo"
                onSelectModule={(targetModuleId) => {
                  if (
                    sectionFilter !== 'All' &&
                    !filteredModules.some((m) => m.id === targetModuleId)
                  ) {
                    setSectionFilter('All');
                  }
                  setSelectedModuleId(targetModuleId);
                  setSelectedLessonId('');
                  setActiveTab('tutorial');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onBackToDashboard={onBackToDashboard}
                onOpenProjects={onOpenProjects}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
