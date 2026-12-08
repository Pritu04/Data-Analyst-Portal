import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  Clock,
  Code2,
  Download,
  ExternalLink,
  FileText,
  FileUp,
  FolderKanban,
  Play,
  RotateCcw,
  Terminal,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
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
  PYTHON_COURSE_MODULES,
  PYTHON_COURSE_PROGRAM_ID,
  PythonSectionKey,
  getAssignmentIdForPythonModule,
  getQuizIdForPythonModule,
} from '../../lib/pythonCourseData';
import { downloadPortalFile, uploadPortalFile } from '../../lib/fileUpload';
import { LessonMarkdownRenderer } from '../ui/LessonMarkdownRenderer';
import { EmptyState, StatusTag } from '../ui/PortalPrimitives';
import { ModuleStepBar } from './ModuleStepBar';

interface StudentPythonCourseViewProps {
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
type SectionFilter = 'All' | PythonSectionKey;

interface OrderRow {
  order_id: string;
  order_date: string;
  region: string;
  category: string;
  product: string;
  units: number;
  unit_price: number;
  discount: number;
  net_revenue: number;
  customer_tier: string;
}

const SAMPLE_ORDERS: OrderRow[] = [
  { order_id: 'PY-1001', order_date: '2026-01-06', region: 'North', category: 'Electronics', product: 'Wireless Mouse', units: 4, unit_price: 35, discount: 0.05, net_revenue: 133.0, customer_tier: 'Pro' },
  { order_id: 'PY-1002', order_date: '2026-01-11', region: 'South', category: 'Software', product: 'Analytics Pro License', units: 2, unit_price: 240, discount: 0.1, net_revenue: 432.0, customer_tier: 'Enterprise' },
  { order_id: 'PY-1003', order_date: '2026-01-18', region: 'West', category: 'Accessories', product: 'USB-C Hub', units: 6, unit_price: 48, discount: 0, net_revenue: 288.0, customer_tier: 'Standard' },
  { order_id: 'PY-1004', order_date: '2026-02-04', region: 'East', category: 'Electronics', product: 'Mechanical Keyboard', units: 3, unit_price: 115, discount: 0.05, net_revenue: 327.75, customer_tier: 'Pro' },
  { order_id: 'PY-1005', order_date: '2026-02-12', region: 'North', category: 'Software', product: 'Cloud Connector', units: 5, unit_price: 160, discount: 0.1, net_revenue: 720.0, customer_tier: 'Enterprise' },
  { order_id: 'PY-1006', order_date: '2026-02-20', region: 'South', category: 'Electronics', product: '27-inch Monitor', units: 2, unit_price: 310, discount: 0.05, net_revenue: 589.0, customer_tier: 'Enterprise' },
  { order_id: 'PY-1007', order_date: '2026-03-03', region: 'West', category: 'Accessories', product: 'Laptop Stand', units: 8, unit_price: 42, discount: 0, net_revenue: 336.0, customer_tier: 'Standard' },
  { order_id: 'PY-1008', order_date: '2026-03-15', region: 'East', category: 'Software', product: 'Analytics Pro License', units: 3, unit_price: 240, discount: 0.1, net_revenue: 648.0, customer_tier: 'Enterprise' },
  { order_id: 'PY-1009', order_date: '2026-03-24', region: 'North', category: 'Electronics', product: 'Noise-Cancel Headset', units: 5, unit_price: 190, discount: 0.05, net_revenue: 902.5, customer_tier: 'Pro' },
  { order_id: 'PY-1010', order_date: '2026-04-02', region: 'South', category: 'Accessories', product: 'Webcam HD', units: 7, unit_price: 68, discount: 0, net_revenue: 476.0, customer_tier: 'Standard' },
];

interface DirtyChurnRow {
  customer_id: string;
  age: number | null;
  monthly_spend: number | null;
  tenure_months: number | null;
  city: string;
  churned: string;
}

const DIRTY_CHURN_ROWS: DirtyChurnRow[] = [
  { customer_id: 'C001', age: 29, monthly_spend: 145.5, tenure_months: 14, city: 'Mumbai', churned: 'No' },
  { customer_id: 'C002', age: null, monthly_spend: 210.0, tenure_months: 22, city: 'Delhi', churned: 'No' },
  { customer_id: 'C002', age: null, monthly_spend: 210.0, tenure_months: 22, city: 'Delhi', churned: 'No' },
  { customer_id: 'C003', age: 41, monthly_spend: 99999.0, tenure_months: 36, city: 'Bengaluru', churned: 'Yes' },
  { customer_id: 'C004', age: 34, monthly_spend: 88.2, tenure_months: null, city: 'Pune', churned: 'No' },
  { customer_id: 'C005', age: 26, monthly_spend: 112.0, tenure_months: 8, city: 'Hyderabad', churned: 'No' },
  { customer_id: 'C006', age: 52, monthly_spend: 310.4, tenure_months: 48, city: 'Chennai', churned: 'Yes' },
  { customer_id: 'C007', age: 31, monthly_spend: null, tenure_months: 11, city: 'Mumbai', churned: 'No' },
  { customer_id: 'C008', age: 29, monthly_spend: 145.5, tenure_months: 14, city: 'Mumbai', churned: 'No' },
];

interface PythonLabPreset {
  id: string;
  label: string;
  description: string;
  code: string;
}

const PYTHON_LAB_PRESETS: Record<string, PythonLabPreset[]> = {
  py_mod_01: [
    {
      id: 'm1_control',
      label: 'Order Tier Loop',
      description: 'Classify orders with if/elif/else and compute Enterprise revenue total.',
      code: `# Module 1: Variables, Control Flow & Loops
revenues = [133.0, 432.0, 288.0, 327.75, 720.0, 589.0, 902.5]
enterprise_total = 0
enterprise_count = 0

for rev in revenues:
    if rev >= 500:
        enterprise_total += rev
        enterprise_count += 1

print(f"Enterprise Orders: {enterprise_count}")
print(f"Enterprise Revenue: \${enterprise_total:,.2f}")`,
    },
    {
      id: 'm1_cast',
      label: 'Type Casting & f-Strings',
      description: 'Parse string revenue inputs and print formatted analyst summary.',
      code: `raw_units = "5"
raw_price = "190.00"
net_rev = int(raw_units) * float(raw_price) * 0.95
print(f"Computed Net Revenue: \${net_rev:,.2f}")`,
    },
  ],
  py_mod_02: [
    {
      id: 'm2_comp',
      label: 'Dict & Comprehension',
      description: 'Filter high-value orders with a list comprehension and summarize by region.',
      code: `# Module 2: Comprehensions & Dictionary Aggregation
orders = df[["order_id", "region", "net_revenue"]]
high_orders = [r for r in df["net_revenue"] if r >= 500]
print(f"High-Value Count (>= $500): {len(high_orders)}")
print(f"High-Value Values: {high_orders}")`,
    },
  ],
  py_mod_03: [
    {
      id: 'm3_numpy',
      label: 'NumPy Vector Stats',
      description: 'Calculate vectorized revenue, mean, median, std, and 75th percentile.',
      code: `# Module 3: NumPy Vectorized Statistics
import numpy as np

rev = np.array(df["net_revenue"])
print(f"Mean: \${np.mean(rev):,.2f}")
print(f"Median: \${np.median(rev):,.2f}")
print(f"Std Dev: \${np.std(rev):,.2f}")
print(f"75th Percentile (Q3): \${np.percentile(rev, 75):,.2f}")`,
    },
    {
      id: 'm3_where',
      label: 'np.where Segmentation',
      description: 'Segment orders into Enterprise vs. Standard using np.where().',
      code: `import numpy as np
tiers = np.where(df["net_revenue"] >= 500, "Enterprise", "Standard")
print("Tier Breakdown:", tiers)`,
    },
  ],
  py_mod_04: [
    {
      id: 'm4_info',
      label: 'df.info() & df.describe()',
      description: 'Inspect DataFrame shape, schema types, and numeric summary.',
      code: `# Module 4: Pandas Schema Audit
df.info()
df.describe()`,
    },
    {
      id: 'm4_loc',
      label: '.loc[] North Filter',
      description: 'Filter North region orders and display product & net_revenue.',
      code: `# Filter North region rows with .loc[]
df.loc[df["region"] == "North", ["order_id", "product", "net_revenue"]]`,
    },
  ],
  py_mod_05: [
    {
      id: 'm5_audit',
      label: 'Null & Duplicate Audit',
      description: 'Inspect missing values and duplicate customer_id rows in dirty churn data.',
      code: `# Module 5: Dirty Churn Dataset Audit
churn_df.isna().sum()
churn_df.duplicated(subset=["customer_id"]).sum()`,
    },
    {
      id: 'm5_clean',
      label: 'Clean & Impute Pipeline',
      description: 'Drop duplicates, clip the 99999 spend outlier via IQR, and impute medians.',
      code: `# Clean Dirty Churn DataFrame
clean_df = churn_df.drop_duplicates(subset=["customer_id"]).copy()
clean_df["age"] = clean_df["age"].fillna(clean_df["age"].median())
clean_df["monthly_spend"] = clean_df["monthly_spend"].clip(upper=400)
clean_df`,
    },
  ],
  py_mod_06: [
    {
      id: 'm6_groupby',
      label: 'GroupBy Region KPI',
      description: 'Aggregate order count, units sold, and total net_revenue per region.',
      code: `# Module 6: GroupBy Regional Summary
df.groupby("region").agg(
    orders=("order_id", "count"),
    units=("units", "sum"),
    total_revenue=("net_revenue", "sum")
)`,
    },
    {
      id: 'm6_pivot',
      label: 'Category Summary',
      description: 'Aggregate net revenue and average order value across product categories.',
      code: `df.groupby("category").agg(
    orders=("order_id", "count"),
    total_revenue=("net_revenue", "sum"),
    avg_order=("net_revenue", "mean")
)`,
    },
  ],
  py_mod_07: [
    {
      id: 'm7_eda',
      label: 'Seaborn EDA Charts',
      description: 'Summarize regional & category revenue visually and inspect correlations.',
      code: `# Module 7: Exploratory Data Analysis & Charting
df.groupby("region")["net_revenue"].sum()
df[["units", "unit_price", "discount", "net_revenue"]].corr()`,
    },
  ],
  py_mod_08: [
    {
      id: 'm8_pipeline',
      label: 'End-to-End Pipeline',
      description: 'Run validation assertions on orders and compute city-level churn KPIs.',
      code: `# Module 8: Production Pipeline + Assertions
assert df["order_id"].is_unique
assert (df["net_revenue"] >= 0).all()
churn_clean.groupby("city").agg(customers=("customer_id", "count"), avg_spend=("monthly_spend", "mean"))`,
    },
  ],
};

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function percentile(nums: number[], p: number): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function pearsonCorr(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / n;
  const meanY = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const den = Math.sqrt(denX * denY);
  return den === 0 ? 0 : Number((num / den).toFixed(2));
}

function runPythonLabSimulation(code: string): {
  logs: string[];
  tableHeaders?: string[];
  tableRows?: (string | number)[][];
  status: 'ok' | 'error';
} {
  const trimmed = code.trim();
  if (!trimmed) {
    return { status: 'error', logs: ['SyntaxError: Code cell is empty.'] };
  }

  const logs: string[] = [];
  let tableHeaders: string[] | undefined;
  let tableRows: (string | number)[][] | undefined;

  const revenues = SAMPLE_ORDERS.map((r) => r.net_revenue);
  const meanRev = revenues.reduce((a, b) => a + b, 0) / revenues.length;
  const medRev = median(revenues);
  const variance =
    revenues.reduce((acc, v) => acc + Math.pow(v - meanRev, 2), 0) / revenues.length;
  const stdRev = Math.sqrt(variance);
  const q75Rev = percentile(revenues, 75);

  // Deduplicated clean churn rows
  const seenIds = new Set<string>();
  const dedupedChurn = DIRTY_CHURN_ROWS.filter((r) => {
    if (seenIds.has(r.customer_id)) return false;
    seenIds.add(r.customer_id);
    return true;
  });
  const validAges = dedupedChurn.map((r) => r.age).filter((a): a is number => a !== null);
  const medAge = median(validAges);
  const validSpends = dedupedChurn
    .map((r) => r.monthly_spend)
    .filter((s): s is number => s !== null && s < 1000);
  const medSpend = median(validSpends);
  const validTenures = dedupedChurn
    .map((r) => r.tenure_months)
    .filter((t): t is number => t !== null);
  const medTenure = median(validTenures);

  const cleanedChurn = dedupedChurn.map((r) => ({
    ...r,
    age: r.age ?? medAge,
    monthly_spend: Math.min(400, r.monthly_spend ?? medSpend),
    tenure_months: r.tenure_months ?? medTenure,
  }));

  if (trimmed.includes('enterprise_total') && trimmed.includes('for rev in revenues')) {
    const ent = revenues.filter((r) => r >= 500);
    const entSum = ent.reduce((a, b) => a + b, 0);
    logs.push(`Enterprise Orders: ${ent.length}`);
    logs.push(`Enterprise Revenue: $${entSum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
  } else if (trimmed.includes('int(raw_units)') || trimmed.includes('float(raw_price)')) {
    logs.push('Computed Net Revenue: $902.50');
  } else if (trimmed.includes('high_orders =')) {
    const high = revenues.filter((r) => r >= 500);
    logs.push(`High-Value Count (>= $500): ${high.length}`);
    logs.push(`High-Value Values: [${high.join(', ')}]`);
  }

  if (trimmed.includes('np.mean') || trimmed.includes('np.median') || trimmed.includes('np.percentile')) {
    logs.push(`Mean: $${meanRev.toFixed(2)}`);
    logs.push(`Median: $${medRev.toFixed(2)}`);
    logs.push(`Std Dev: $${stdRev.toFixed(2)}`);
    logs.push(`75th Percentile (Q3): $${q75Rev.toFixed(2)}`);
  }

  if (trimmed.includes('np.where')) {
    const tiers = SAMPLE_ORDERS.map((o) => (o.net_revenue >= 500 ? 'Enterprise' : 'Standard'));
    const entCount = tiers.filter((t) => t === 'Enterprise').length;
    logs.push(`Tier Breakdown: array([${tiers.map((t) => `'${t}'`).join(', ')}])`);
    logs.push(`Summary: ${entCount} Enterprise, ${tiers.length - entCount} Standard`);
  }

  if (trimmed.includes('df.info()')) {
    logs.push('<class \'pandas.core.frame.DataFrame\'>');
    logs.push(`RangeIndex: ${SAMPLE_ORDERS.length} entries, 0 to ${SAMPLE_ORDERS.length - 1}`);
    logs.push('Columns (10): order_id (object), order_date (datetime64), region (object), category (object), product (object), units (int64), unit_price (float64), discount (float64), net_revenue (float64), customer_tier (object)');
    logs.push('Non-null count: 10/10 across all columns · Memory usage: 960 bytes');
  }

  if (trimmed.includes('df.describe()')) {
    tableHeaders = ['Metric', 'units', 'unit_price', 'discount', 'net_revenue'];
    const units = SAMPLE_ORDERS.map((r) => r.units);
    const prices = SAMPLE_ORDERS.map((r) => r.unit_price);
    tableRows = [
      ['count', 10, 10, 10, 10],
      ['mean', (units.reduce((a, b) => a + b, 0) / 10).toFixed(1), (prices.reduce((a, b) => a + b, 0) / 10).toFixed(2), '0.05', meanRev.toFixed(2)],
      ['min', Math.min(...units), Math.min(...prices).toFixed(2), '0.00', Math.min(...revenues).toFixed(2)],
      ['50%', median(units).toFixed(1), median(prices).toFixed(2), '0.05', medRev.toFixed(2)],
      ['max', Math.max(...units), Math.max(...prices).toFixed(2), '0.10', Math.max(...revenues).toFixed(2)],
    ];
  }

  if (trimmed.includes('df.loc[') && trimmed.includes('North')) {
    const north = SAMPLE_ORDERS.filter((r) => r.region === 'North');
    tableHeaders = ['order_id', 'product', 'net_revenue'];
    tableRows = north.map((r) => [r.order_id, r.product, `$${r.net_revenue.toFixed(2)}`]);
    logs.push(`Returned ${north.length} North region rows via .loc[]`);
  }

  if (trimmed.includes('churn_df.isna().sum()') || trimmed.includes('duplicated')) {
    const nullAge = DIRTY_CHURN_ROWS.filter((r) => r.age === null).length;
    const nullSpend = DIRTY_CHURN_ROWS.filter((r) => r.monthly_spend === null).length;
    const nullTenure = DIRTY_CHURN_ROWS.filter((r) => r.tenure_months === null).length;
    const dupCount = DIRTY_CHURN_ROWS.length - dedupedChurn.length;
    logs.push(`Null Audit -> age: ${nullAge}, monthly_spend: ${nullSpend}, tenure_months: ${nullTenure}`);
    logs.push(`Duplicate customer_id rows detected: ${dupCount}`);
    tableHeaders = ['Column', 'Missing Count', 'Data Issue'];
    tableRows = [
      ['customer_id', 0, `${dupCount} duplicate row (C002)`],
      ['age', nullAge, 'Impute with median (31.0)'],
      ['monthly_spend', nullSpend, 'Outlier 99999.0 in C003 -> clip via IQR'],
      ['tenure_months', nullTenure, 'Impute with median (14.0)'],
    ];
  }

  if (trimmed.includes('clean_df = churn_df.drop_duplicates')) {
    logs.push(`Deduplicated ${DIRTY_CHURN_ROWS.length} -> ${cleanedChurn.length} unique customers.`);
    logs.push('Clipped extreme outlier (99999.0 -> 400.0) & imputed missing medians. Remaining nulls: 0.');
    tableHeaders = ['customer_id', 'age', 'monthly_spend', 'tenure_months', 'city', 'churned'];
    tableRows = cleanedChurn.map((r) => [
      r.customer_id,
      r.age,
      `$${r.monthly_spend.toFixed(2)}`,
      r.tenure_months,
      r.city,
      r.churned,
    ]);
  }

  if (trimmed.includes('df.groupby("region")')) {
    const map = new Map<string, { orders: number; units: number; rev: number }>();
    for (const r of SAMPLE_ORDERS) {
      const prev = map.get(r.region) || { orders: 0, units: 0, rev: 0 };
      prev.orders += 1;
      prev.units += r.units;
      prev.rev += r.net_revenue;
      map.set(r.region, prev);
    }
    const sorted = Array.from(map.entries()).sort((a, b) => b[1].rev - a[1].rev);
    tableHeaders = ['region', 'orders', 'units', 'total_revenue'];
    tableRows = sorted.map(([reg, v]) => [reg, v.orders, v.units, `$${v.rev.toFixed(2)}`]);
    logs.push('Grouped orders by region and computed aggregate KPIs.');
  }

  if (trimmed.includes('df.groupby("category")')) {
    const map = new Map<string, { orders: number; rev: number }>();
    for (const r of SAMPLE_ORDERS) {
      const prev = map.get(r.category) || { orders: 0, rev: 0 };
      prev.orders += 1;
      prev.rev += r.net_revenue;
      map.set(r.category, prev);
    }
    const sorted = Array.from(map.entries()).sort((a, b) => b[1].rev - a[1].rev);
    tableHeaders = ['category', 'orders', 'total_revenue', 'avg_order'];
    tableRows = sorted.map(([cat, v]) => [
      cat,
      v.orders,
      `$${v.rev.toFixed(2)}`,
      `$${(v.rev / v.orders).toFixed(2)}`,
    ]);
    logs.push('Aggregated revenue and average ticket size by category.');
  }

  if (trimmed.includes('.corr()')) {
    const units = SAMPLE_ORDERS.map((r) => r.units);
    const prices = SAMPLE_ORDERS.map((r) => r.unit_price);
    const revs = SAMPLE_ORDERS.map((r) => r.net_revenue);
    tableHeaders = ['Feature', 'units', 'unit_price', 'net_revenue'];
    tableRows = [
      ['units', '1.00', pearsonCorr(units, prices), pearsonCorr(units, revs)],
      ['unit_price', pearsonCorr(prices, units), '1.00', pearsonCorr(prices, revs)],
      ['net_revenue', pearsonCorr(revs, units), pearsonCorr(revs, prices), '1.00'],
    ];
    logs.push('Computed Pearson correlation matrix across numeric order columns.');
  }

  if (trimmed.includes('assert df["order_id"].is_unique')) {
    logs.push('PASS: assert df["order_id"].is_unique (10/10 unique)');
    logs.push('PASS: assert (df["net_revenue"] >= 0).all()');
    const cityMap = new Map<string, { count: number; spend: number }>();
    for (const r of cleanedChurn) {
      const prev = cityMap.get(r.city) || { count: 0, spend: 0 };
      prev.count += 1;
      prev.spend += r.monthly_spend;
      cityMap.set(r.city, prev);
    }
    tableHeaders = ['city', 'customers', 'avg_spend'];
    tableRows = Array.from(cityMap.entries()).map(([city, v]) => [
      city,
      v.count,
      `$${(v.spend / v.count).toFixed(2)}`,
    ]);
  }

  if (logs.length === 0 && !tableRows) {
    // Support custom print("...") or df.head() expressions
    const printMatches = [...trimmed.matchAll(/print\((?:f)?["']([^"']+)["']\)/g)];
    if (printMatches.length > 0) {
      printMatches.forEach((m) => logs.push(m[1]));
    } else if (trimmed.includes('df.head')) {
      tableHeaders = ['order_id', 'region', 'category', 'product', 'units', 'net_revenue'];
      tableRows = SAMPLE_ORDERS.slice(0, 5).map((r) => [
        r.order_id,
        r.region,
        r.category,
        r.product,
        r.units,
        `$${r.net_revenue.toFixed(2)}`,
      ]);
      logs.push('Displayed top 5 rows of python_ecommerce_orders.csv');
    } else {
      logs.push('Cell executed successfully (0 errors). Try df.info(), df.describe(), df.groupby("region"), or select a preset above.');
    }
  }

  return { status: 'ok', logs, tableHeaders, tableRows };
}

export function StudentPythonCourseView({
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
}: StudentPythonCourseViewProps) {
  const pythonModules = useMemo(
    () =>
      allModules
        .filter((m) => m.programId === PYTHON_COURSE_PROGRAM_ID || m.id.startsWith('py_mod_'))
        .sort((a, b) => a.orderIndex - b.orderIndex || a.weekNumber - b.weekNumber),
    [allModules]
  );

  const [sectionFilter, setSectionFilter] = useState<SectionFilter>('All');
  const [selectedModuleId, setSelectedModuleId] = useState<string>(
    pythonModules[0]?.id || 'py_mod_01'
  );
  const [activeTab, setActiveTab] = useState<LessonTab>('tutorial');
  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [showObjectives, setShowObjectives] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  // Python Interactive Lab State
  const [codeValue, setCodeValue] = useState(PYTHON_LAB_PRESETS.py_mod_01[0].code);
  const [labOutput, setLabOutput] = useState(() =>
    runPythonLabSimulation(PYTHON_LAB_PRESETS.py_mod_01[0].code)
  );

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
    if (pythonModules.length > 0 && !pythonModules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(pythonModules[0].id);
    }
  }, [pythonModules, selectedModuleId]);

  const activeModule =
    pythonModules.find((m) => m.id === selectedModuleId) || pythonModules[0];

  const activeMeta = useMemo(
    () => PYTHON_COURSE_MODULES.find((m) => m.id === activeModule?.id),
    [activeModule]
  );

  const completedLessonIds = useMemo(
    () => new Set(lessonProgress.filter((p) => p.completed).map((p) => p.lessonId)),
    [lessonProgress]
  );

  const pythonModuleLessonsMap = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    for (const m of pythonModules) {
      map.set(
        m.id,
        allLessons
          .filter((l) => l.moduleId === m.id)
          .sort((a, b) => a.orderIndex - b.orderIndex)
      );
    }
    return map;
  }, [pythonModules, allLessons]);

  const totalPythonLessons = useMemo(() => {
    const modIds = new Set(pythonModules.map((m) => m.id));
    return allLessons.filter((l) => modIds.has(l.moduleId));
  }, [pythonModules, allLessons]);

  const completedPythonLessonsCount = totalPythonLessons.filter((l) =>
    completedLessonIds.has(l.id)
  ).length;

  const completedPythonModulesCount = pythonModules.filter((m) => {
    const modLessons = pythonModuleLessonsMap.get(m.id) || [];
    return modLessons.length > 0 && modLessons.every((l) => completedLessonIds.has(l.id));
  }).length;

  const overallCoursePct =
    totalPythonLessons.length > 0
      ? Math.round((completedPythonLessonsCount / totalPythonLessons.length) * 100)
      : 0;

  const moduleLessons = activeModule ? pythonModuleLessonsMap.get(activeModule.id) || [] : [];
  const activeLesson =
    moduleLessons.find((l) => l.id === selectedLessonId) || moduleLessons[0];

  const moduleResources = useMemo(
    () => (activeModule ? allResources.filter((r) => r.moduleId === activeModule.id) : []),
    [allResources, activeModule]
  );

  const linkedQuiz = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getQuizIdForPythonModule(activeModule.id);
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
    () =>
      linkedQuiz
        ? quizAttempts.filter((qa) => qa.quizId === linkedQuiz.id)
        : [],
    [linkedQuiz, quizAttempts]
  );

  const bestQuizAttempt = useMemo(() => {
    if (linkedQuizAttempts.length === 0) return undefined;
    return [...linkedQuizAttempts].sort((a, b) => b.percentage - a.percentage)[0];
  }, [linkedQuizAttempts]);

  const linkedAssignment = useMemo(() => {
    if (!activeModule) return undefined;
    const expectedId = getAssignmentIdForPythonModule(activeModule.id);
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

  const pythonProjects = useMemo(
    () =>
      projects.filter(
        (p) =>
          p.id.startsWith('proj_py_') ||
          p.tools.some((t) => t.toLowerCase().includes('python') || t.toLowerCase().includes('pandas'))
      ),
    [projects]
  );

  const presets = useMemo(
    () => PYTHON_LAB_PRESETS[activeModule?.id || 'py_mod_01'] || PYTHON_LAB_PRESETS.py_mod_01,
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
      setCodeValue(firstPreset.code);
      setLabOutput(runPythonLabSimulation(firstPreset.code));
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
    if (sectionFilter === 'All') return pythonModules;
    const allowedIds = new Set(
      PYTHON_COURSE_MODULES.filter((m) => m.sectionName === sectionFilter).map((m) => m.id)
    );
    return pythonModules.filter((m) => allowedIds.has(m.id));
  }, [pythonModules, sectionFilter]);

  const regionChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of SAMPLE_ORDERS) {
      map.set(row.region, (map.get(row.region) || 0) + row.net_revenue);
    }
    return Array.from(map.entries()).map(([region, revenue]) => ({
      region,
      revenue: Math.round(revenue),
    }));
  }, []);

  const categoryChartData = useMemo(() => {
    const map = new Map<string, { revenue: number; units: number }>();
    for (const row of SAMPLE_ORDERS) {
      const prev = map.get(row.category) || { revenue: 0, units: 0 };
      prev.revenue += row.net_revenue;
      prev.units += row.units;
      map.set(row.category, prev);
    }
    return Array.from(map.entries()).map(([category, v]) => ({
      category,
      revenue: Math.round(v.revenue),
      units: v.units,
    }));
  }, []);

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
    setSecondsLeft((linkedQuiz.durationMinutes || 15) * 60);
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
        (linkedQuiz.durationMinutes || 15) * 60 - secondsLeft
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
      let fileName = linkedSubmission?.fileName || 'python_solution_notes.txt';
      let fileType = linkedSubmission?.fileType || 'TXT';
      let fileSize = linkedSubmission?.fileSize || 0;

      if (file) {
        const uploaded = await uploadPortalFile(file);
        fileUrl = uploaded.fileUrl;
        fileName = uploaded.fileName;
        fileType = uploaded.fileType;
        fileSize = uploaded.fileSize;
      } else if (!fileUrl && notes.trim()) {
        fileUrl = 'inline://python-notes';
      }

      if (!fileUrl && status === 'Submitted') {
        setActionError('Please upload your .py / .ipynb notebook or add solution notes before submitting.');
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
          ? 'Python assignment submitted for mentor review.'
          : 'Draft progress saved.'
      );
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to save assignment submission.');
    } finally {
      setUploadingAssignment(false);
    }
  };

  if (pythonModules.length === 0) {
    return (
      <EmptyState
        icon={Code2}
        title="Python Course Not Loaded"
        description="Your Python for Data Analytics modules are being synchronized. Refresh or ask an administrator to run Curriculum Sync."
      />
    );
  }

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="space-y-6">
      {/* Course Header Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-blue-700 mb-1.5">
              <Code2 className="w-4 h-4" />
              PYTHON FOR DATA ANALYTICS · 2 WEEKS (14 DAYS) · 8 MODULES
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Python, NumPy, Pandas &amp; Exploratory Data Analysis
            </h2>
            <p className="text-sm text-slate-600 mt-1 leading-relaxed">
              Master core Python control flow, vectorized NumPy math, Pandas DataFrame cleaning and
              groupby aggregations, and Seaborn/Matplotlib EDA through live code labs and 4 projects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/python-sales-sample', 'python_ecommerce_orders.csv')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Orders CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/python-dirty-customers', 'raw_customer_churn_dirty.csv')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              Dirty Churn CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadPortalFile('/api/datasets/python-cheatsheet', 'python_pandas_numpy_reference.txt')
              }
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <FileText className="w-3.5 h-3.5" />
              Cheat Sheet
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-5 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="md:col-span-2">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5">
              <span className="font-medium">
                Course Completion ({completedPythonLessonsCount}/{totalPythonLessons.length} lessons ·{' '}
                {completedPythonModulesCount}/{pythonModules.length} modules)
              </span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {overallCoursePct}%
              </span>
            </div>
            <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all"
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
                'Python Foundations',
                'NumPy & Pandas',
                'Data Cleaning & EDA',
                'Visualization & Projects',
              ] as SectionFilter[]
            ).map((sec) => (
              <button
                key={sec}
                type="button"
                onClick={() => setSectionFilter(sec)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors ${
                  sectionFilter === sec
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sec}
              </button>
            ))}
          </div>

          <div className="space-y-1.5">
            {filteredModules.map((mod) => {
              const modLessons = pythonModuleLessonsMap.get(mod.id) || [];
              const doneCount = modLessons.filter((l) => completedLessonIds.has(l.id)).length;
              const allDone = modLessons.length > 0 && doneCount === modLessons.length;
              const isSelected = mod.id === activeModule?.id;
              const meta = PYTHON_COURSE_MODULES.find((m) => m.id === mod.id);

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-blue-50/70 border-blue-400'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-slate-500">
                    <span>
                      MODULE {mod.weekNumber} · {meta?.sectionName || 'Python'}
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
              {/* Module Summary Card */}
              <div className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-blue-700 font-semibold">
                      MODULE {activeModule.weekNumber} OF {pythonModules.length} ·{' '}
                      {activeMeta?.sectionName || 'Python Analytics'}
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
                    <div className="bg-blue-50/70 border border-blue-200 rounded-lg p-3.5">
                      <div className="text-xs font-semibold text-blue-900 flex items-center gap-1.5 mb-1">
                        <Wrench className="w-3.5 h-3.5" />
                        Module Practical Exercise
                      </div>
                      <p className="text-xs text-blue-800 leading-relaxed">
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
                      { id: 'lab', label: 'Interactive Python Lab', icon: Terminal },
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
                            ? 'bg-blue-600 text-white'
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
                                ? 'border-blue-500 bg-blue-50 text-blue-900'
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
                            Module Datasets &amp; Reference Files
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {moduleResources.map((res) => (
                              <button
                                key={res.id}
                                type="button"
                                onClick={() => downloadPortalFile(res.fileUrl, res.fileName)}
                                className="flex items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 hover:border-blue-300 hover:bg-blue-50/40 text-left transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-slate-900 truncate">
                                    {res.title}
                                  </div>
                                  <div className="text-[11px] font-mono text-slate-500 truncate">
                                    {res.resourceType} · {res.fileName}
                                  </div>
                                </div>
                                <Download className="w-4 h-4 text-blue-600 shrink-0" />
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: INTERACTIVE PYTHON LAB */}
              {activeTab === 'lab' && (
                <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-base font-bold text-slate-900 flex items-center gap-2">
                        <Terminal className="w-4 h-4 text-blue-600" />
                        Interactive Python &amp; Pandas Sandbox
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Loaded DataFrames: <span className="font-mono">df</span>{' '}
                        (python_ecommerce_orders.csv, 10 rows) and{' '}
                        <span className="font-mono">churn_df</span> (raw_customer_churn_dirty.csv,
                        9 rows).
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {presets.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setCodeValue(preset.code);
                            setLabOutput(runPythonLabSimulation(preset.code));
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium bg-blue-50 text-blue-800 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors"
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-slate-950 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-2 bg-slate-900 border-b border-slate-800">
                      <span className="text-[11px] font-mono text-slate-300">
                        In [1]: Python 3.12 · NumPy &amp; Pandas Notebook Cell
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const resetCode = presets[0]?.code || '';
                            setCodeValue(resetCode);
                            setLabOutput(runPythonLabSimulation(resetCode));
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-white rounded"
                        >
                          <RotateCcw className="w-3 h-3" />
                          Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setLabOutput(runPythonLabSimulation(codeValue))}
                          className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors"
                        >
                          <Play className="w-3 h-3" />
                          Run Cell
                        </button>
                      </div>
                    </div>
                    <textarea
                      rows={9}
                      value={codeValue}
                      onChange={(e) => setCodeValue(e.target.value)}
                      spellCheck={false}
                      className="w-full p-4 bg-slate-950 text-emerald-300 font-mono text-xs leading-relaxed focus:outline-none resize-y"
                    />
                  </div>

                  {/* Output Console */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                    <div className="text-[11px] font-mono font-semibold text-slate-500">
                      Out [1]: Console &amp; DataFrame Output
                    </div>

                    {labOutput.logs.length > 0 && (
                      <div className="bg-white border border-slate-200 rounded-lg p-3 font-mono text-xs text-slate-800 space-y-1">
                        {labOutput.logs.map((line, i) => (
                          <div key={i}>{line}</div>
                        ))}
                      </div>
                    )}

                    {labOutput.tableHeaders && labOutput.tableRows && (
                      <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
                        <table className="w-full text-xs text-left">
                          <thead className="bg-slate-100 text-slate-700 font-mono">
                            <tr>
                              {labOutput.tableHeaders.map((h) => (
                                <th key={h} className="px-3 py-2 font-semibold">
                                  {h}
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-mono">
                            {labOutput.tableRows.map((row, rIdx) => (
                              <tr key={rIdx}>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx} className="px-3 py-2 text-slate-700 tabular-nums">
                                    {cell === null ? 'NaN' : String(cell)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  {/* Live EDA Chart Preview for Modules 6-8 */}
                  {(activeModule.weekNumber >= 6 || activeTab === 'lab') && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                      <div className="border border-slate-200 rounded-xl p-4">
                        <div className="text-xs font-semibold text-slate-900 mb-3">
                          Seaborn / Matplotlib Preview: Revenue by Region ($)
                        </div>
                        <div className="h-52">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={regionChartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="region" tick={{ fontSize: 11 }} />
                              <YAxis tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Bar dataKey="revenue" name="Net Revenue ($)" fill="#2563eb" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>

                      <div className="border border-slate-200 rounded-xl p-4">
                        <div className="text-xs font-semibold text-slate-900 mb-3">
                          Category Revenue &amp; Units Sold
                        </div>
                        <div className="h-52">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={categoryChartData}>
                              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                              <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                              <YAxis tick={{ fontSize: 11 }} />
                              <Tooltip />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar dataKey="revenue" name="Revenue ($)" fill="#0284c7" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  )}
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
                            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg"
                          >
                            {linkedQuizAttempts.length > 0 ? 'Retake Quiz' : 'Start Module Quiz'}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-5">
                          <div className="flex items-center justify-between text-xs font-mono text-slate-600 bg-slate-50 px-3 py-2 rounded-lg">
                            <span>Questions: {linkedQuestions.length}</span>
                            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                              <Clock className="w-3.5 h-3.5 text-blue-600" />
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
                                        ? 'border-blue-500 bg-blue-50 text-blue-900'
                                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                    }`}
                                  >
                                    <input
                                      type="radio"
                                      name={`py_quiz_${qq.id}`}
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
                            className="w-full py-2.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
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
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md"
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
                            Upload Python Script / Notebook (.py, .ipynb, .csv, .pdf)
                          </label>
                          <input
                            type="file"
                            accept=".py,.ipynb,.csv,.pdf,.txt,.json,.xlsx"
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Solution Summary &amp; Findings
                          </label>
                          <textarea
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder={
                              linkedSubmission?.notes ||
                              'Paste key Python findings, metrics, or repository link...'
                            }
                            className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg"
                          >
                            {uploadingAssignment ? 'Submitting...' : 'Submit Assignment'}
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Linked Python Capstone Projects */}
              {pythonProjects.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-xl p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <FolderKanban className="w-4 h-4 text-blue-600" />
                        Python Portfolio Projects ({pythonProjects.length})
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Apply Pandas, NumPy, and Seaborn to real-world business datasets.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={onOpenProjects}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      Open Projects Tab
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {pythonProjects.map((proj) => (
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
                            className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:text-blue-700"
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
                modules={pythonModules}
                activeModuleId={activeModule.id}
                accentColor="blue"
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
