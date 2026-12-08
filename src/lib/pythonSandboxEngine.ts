export interface PythonOrderRow {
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

export interface PythonDirtyChurnRow {
  customer_id: string;
  age: number | null;
  monthly_spend: number | null;
  tenure_months: number | null;
  city: string;
  churned: string;
}

export const SAMPLE_ORDERS: PythonOrderRow[] = [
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

export const DIRTY_CHURN_ROWS: PythonDirtyChurnRow[] = [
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

export interface PythonRunResult {
  logs: string[];
  tableHeaders?: string[];
  tableRows?: (string | number | null)[][];
  status: 'ok' | 'error';
  executionMs: number;
}

class PyRuntimeError extends Error {
  constructor(
    public pyType: string,
    message: string,
    public line?: number
  ) {
    super(message);
  }
}

class PyTuple {
  constructor(public items: unknown[]) {}
}

class PyDict {
  map = new Map<string, { key: unknown; value: unknown }>();
  constructor(entries?: [unknown, unknown][]) {
    if (entries) {
      for (const [k, v] of entries) {
        this.set(k, v);
      }
    }
  }
  private keyStr(k: unknown): string {
    if (k === null) return 'null:';
    if (typeof k === 'number') return `num:${k}`;
    if (typeof k === 'boolean') return `bool:${k}`;
    return `str:${String(k)}`;
  }
  get(k: unknown): unknown {
    return this.map.get(this.keyStr(k))?.value;
  }
  has(k: unknown): boolean {
    return this.map.has(this.keyStr(k));
  }
  set(k: unknown, v: unknown): void {
    this.map.set(this.keyStr(k), { key: k, value: v });
  }
  keys(): unknown[] {
    return Array.from(this.map.values()).map((e) => e.key);
  }
  values(): unknown[] {
    return Array.from(this.map.values()).map((e) => e.value);
  }
  items(): PyTuple[] {
    return Array.from(this.map.values()).map((e) => new PyTuple([e.key, e.value]));
  }
}

class PySet {
  valuesList: unknown[] = [];
  private seen = new Set<string>();
  constructor(items?: unknown[]) {
    if (items) {
      for (const item of items) this.add(item);
    }
  }
  private keyStr(v: unknown): string {
    return `${typeof v}:${String(v)}`;
  }
  add(v: unknown): void {
    const k = this.keyStr(v);
    if (!this.seen.has(k)) {
      this.seen.add(k);
      this.valuesList.push(v);
    }
  }
  has(v: unknown): boolean {
    return this.seen.has(this.keyStr(v));
  }
}

class KwArg {
  constructor(
    public name: string,
    public value: unknown
  ) {}
}

class PySlice {
  constructor(
    public start: number | null,
    public stop: number | null,
    public step: number | null
  ) {}
}

function calcMedian(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function calcStd(nums: number[], ddof = 0): number {
  if (nums.length <= ddof) return 0;
  const mean = nums.reduce((a, b) => a + b, 0) / nums.length;
  const sumSq = nums.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  return Math.sqrt(sumSq / (nums.length - ddof));
}

function calcPercentile(nums: number[], p: number): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

function calcPearson(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let dx2 = 0;
  let dy2 = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    num += dx * dy;
    dx2 += dx * dx;
    dy2 += dy * dy;
  }
  const den = Math.sqrt(dx2 * dy2);
  return den === 0 ? 0 : Number((num / den).toFixed(2));
}

class NpArray {
  constructor(public data: unknown[]) {}
  get length(): number {
    return this.data.length;
  }
  get shape(): PyTuple {
    return new PyTuple([this.data.length]);
  }
  toNums(): number[] {
    return this.data.map((v) => Number(v)).filter((n) => !Number.isNaN(n));
  }
  sum(): number {
    return this.toNums().reduce((a, b) => a + b, 0);
  }
  mean(): number {
    const n = this.toNums();
    return n.length > 0 ? n.reduce((a, b) => a + b, 0) / n.length : 0;
  }
  min(): number {
    const n = this.toNums();
    return n.length > 0 ? Math.min(...n) : 0;
  }
  max(): number {
    const n = this.toNums();
    return n.length > 0 ? Math.max(...n) : 0;
  }
  std(): number {
    return calcStd(this.toNums(), 0);
  }
  tolist(): unknown[] {
    return [...this.data];
  }
}

class PdSeries {
  constructor(
    public data: unknown[],
    public name = '',
    public index?: unknown[]
  ) {}
  get length(): number {
    return this.data.length;
  }
  get is_unique(): boolean {
    const seen = new Set<string>();
    for (const v of this.data) {
      const k = `${typeof v}:${String(v)}`;
      if (seen.has(k)) return false;
      seen.add(k);
    }
    return true;
  }
  private numericValues(): number[] {
    return this.data
      .filter((v) => v !== null && v !== undefined && typeof v !== 'boolean')
      .map((v) => Number(v))
      .filter((n) => !Number.isNaN(n));
  }
  sum(): number {
    return this.data.reduce<number>((acc, v) => {
      if (typeof v === 'boolean') return acc + (v ? 1 : 0);
      if (typeof v === 'number' && !Number.isNaN(v)) return acc + v;
      return acc;
    }, 0);
  }
  mean(): number {
    const nums = this.numericValues();
    return nums.length > 0 ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
  }
  median(): number {
    return calcMedian(this.numericValues());
  }
  min(): number {
    const nums = this.numericValues();
    return nums.length > 0 ? Math.min(...nums) : 0;
  }
  max(): number {
    const nums = this.numericValues();
    return nums.length > 0 ? Math.max(...nums) : 0;
  }
  std(): number {
    return calcStd(this.numericValues(), 1);
  }
  count(): number {
    return this.data.filter((v) => v !== null && v !== undefined && !Number.isNaN(v as number))
      .length;
  }
  nunique(): number {
    return new Set(
      this.data.filter((v) => v !== null && v !== undefined).map((v) => String(v))
    ).size;
  }
  unique(): NpArray {
    const out: unknown[] = [];
    const seen = new Set<string>();
    for (const v of this.data) {
      const k = String(v);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(v);
      }
    }
    return new NpArray(out);
  }
  isna(): PdSeries {
    return new PdSeries(
      this.data.map((v) => v === null || v === undefined || (typeof v === 'number' && Number.isNaN(v))),
      this.name,
      this.index
    );
  }
  notna(): PdSeries {
    return new PdSeries(
      this.data.map((v) => v !== null && v !== undefined && !(typeof v === 'number' && Number.isNaN(v))),
      this.name,
      this.index
    );
  }
  fillna(val: unknown): PdSeries {
    return new PdSeries(
      this.data.map((v) => (v === null || v === undefined ? val : v)),
      this.name,
      this.index
    );
  }
  clip(lower?: number | null, upper?: number | null): PdSeries {
    return new PdSeries(
      this.data.map((v) => {
        if (v === null || v === undefined) return v;
        let num = Number(v);
        if (Number.isNaN(num)) return v;
        if (lower !== undefined && lower !== null) num = Math.max(lower, num);
        if (upper !== undefined && upper !== null) num = Math.min(upper, num);
        return num;
      }),
      this.name,
      this.index
    );
  }
  all(): boolean {
    return this.data.every((v) => Boolean(v));
  }
  any(): boolean {
    return this.data.some((v) => Boolean(v));
  }
  tolist(): unknown[] {
    return [...this.data];
  }
  head(n = 5): PdSeries {
    return new PdSeries(
      this.data.slice(0, n),
      this.name,
      this.index ? this.index.slice(0, n) : undefined
    );
  }
  value_counts(): PdSeries {
    const counts = new Map<string, number>();
    for (const v of this.data) {
      if (v === null || v === undefined) continue;
      const key = String(v);
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    return new PdSeries(
      sorted.map((e) => e[1]),
      'count',
      sorted.map((e) => e[0])
    );
  }
  toTable(): { headers: string[]; rows: (string | number | null)[][] } {
    const labels = this.index || this.data.map((_, idx) => idx);
    return {
      headers: ['Index', this.name || 'Value'],
      rows: this.data.map((val, idx) => [
        labels[idx] as string | number,
        formatCell(val),
      ]),
    };
  }
}

function formatCell(val: unknown): string | number | null {
  if (val === null || val === undefined) return null;
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return val;
    return Number(val.toFixed(2));
  }
  if (typeof val === 'boolean') return val ? 'True' : 'False';
  return String(val);
}

class PdDataFrame {
  columns: string[];
  rows: Record<string, unknown>[];

  constructor(rows: Record<string, unknown>[], columns?: string[]) {
    this.rows = rows.map((r) => ({ ...r }));
    if (columns && columns.length > 0) {
      this.columns = [...columns];
    } else if (rows.length > 0) {
      const colSet = new Set<string>();
      for (const r of rows) {
        for (const k of Object.keys(r)) colSet.add(k);
      }
      this.columns = Array.from(colSet);
    } else {
      this.columns = [];
    }
  }

  get shape(): PyTuple {
    return new PyTuple([this.rows.length, this.columns.length]);
  }

  get dtypes(): PdSeries {
    const types = this.columns.map((col) => {
      const sample = this.rows.find((r) => r[col] !== null && r[col] !== undefined)?.[col];
      if (typeof sample === 'number') return Number.isInteger(sample) ? 'int64' : 'float64';
      if (typeof sample === 'boolean') return 'bool';
      return 'object';
    });
    return new PdSeries(types, 'dtype', this.columns);
  }

  copy(): PdDataFrame {
    return new PdDataFrame(this.rows, this.columns);
  }

  head(n = 5): PdDataFrame {
    return new PdDataFrame(this.rows.slice(0, Math.max(0, n)), this.columns);
  }

  tail(n = 5): PdDataFrame {
    const count = Math.max(0, n);
    return new PdDataFrame(count === 0 ? [] : this.rows.slice(-count), this.columns);
  }

  col(name: string): PdSeries {
    if (!this.columns.includes(name)) {
      throw new PyRuntimeError('KeyError', `'${name}'`);
    }
    return new PdSeries(
      this.rows.map((r) => (r[name] === undefined ? null : r[name])),
      name
    );
  }

  selectColumns(cols: string[]): PdDataFrame {
    for (const c of cols) {
      if (!this.columns.includes(c)) {
        throw new PyRuntimeError('KeyError', `['${c}'] not in index`);
      }
    }
    return new PdDataFrame(
      this.rows.map((r) => {
        const obj: Record<string, unknown> = {};
        for (const c of cols) obj[c] = r[c] ?? null;
        return obj;
      }),
      cols
    );
  }

  filterMask(mask: boolean[]): PdDataFrame {
    const filtered = this.rows.filter((_, idx) => Boolean(mask[idx]));
    return new PdDataFrame(filtered, this.columns);
  }

  setColumn(name: string, val: unknown): void {
    if (!this.columns.includes(name)) {
      this.columns.push(name);
    }
    if (val instanceof PdSeries || val instanceof NpArray) {
      const arr = val.data;
      this.rows.forEach((r, idx) => {
        r[name] = idx < arr.length ? arr[idx] : null;
      });
    } else if (Array.isArray(val)) {
      this.rows.forEach((r, idx) => {
        r[name] = idx < val.length ? val[idx] : null;
      });
    } else {
      this.rows.forEach((r) => {
        r[name] = val;
      });
    }
  }

  isna(): PdDataFrame {
    const maskRows = this.rows.map((r) => {
      const obj: Record<string, unknown> = {};
      for (const c of this.columns) {
        const v = r[c];
        obj[c] = v === null || v === undefined || (typeof v === 'number' && Number.isNaN(v));
      }
      return obj;
    });
    return new PdDataFrame(maskRows, this.columns);
  }

  sum(): PdSeries {
    const sums = this.columns.map((c) => this.col(c).sum());
    return new PdSeries(sums, 'sum', this.columns);
  }

  mean(): PdSeries {
    const numCols = this.numericColumns();
    return new PdSeries(
      numCols.map((c) => this.col(c).mean()),
      'mean',
      numCols
    );
  }

  duplicated(subset?: string[]): PdSeries {
    const cols = subset && subset.length > 0 ? subset : this.columns;
    const seen = new Set<string>();
    const flags = this.rows.map((r) => {
      const key = cols.map((c) => `${typeof r[c]}:${String(r[c])}`).join('|');
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    });
    return new PdSeries(flags, 'duplicated');
  }

  drop_duplicates(subset?: string[]): PdDataFrame {
    const cols = subset && subset.length > 0 ? subset : this.columns;
    const seen = new Set<string>();
    const kept: Record<string, unknown>[] = [];
    for (const r of this.rows) {
      const key = cols.map((c) => `${typeof r[c]}:${String(r[c])}`).join('|');
      if (!seen.has(key)) {
        seen.add(key);
        kept.push(r);
      }
    }
    return new PdDataFrame(kept, this.columns);
  }

  dropna(): PdDataFrame {
    const kept = this.rows.filter((r) =>
      this.columns.every((c) => r[c] !== null && r[c] !== undefined)
    );
    return new PdDataFrame(kept, this.columns);
  }

  fillna(val: unknown): PdDataFrame {
    const updated = this.rows.map((r) => {
      const obj: Record<string, unknown> = {};
      for (const c of this.columns) {
        obj[c] = r[c] === null || r[c] === undefined ? val : r[c];
      }
      return obj;
    });
    return new PdDataFrame(updated, this.columns);
  }

  sort_values(by: string | string[], ascending = true): PdDataFrame {
    const sortCols = Array.isArray(by) ? by : [by];
    const sorted = [...this.rows].sort((a, b) => {
      for (const c of sortCols) {
        const va = a[c];
        const vb = b[c];
        if (va === vb) continue;
        if (va === null || va === undefined) return 1;
        if (vb === null || vb === undefined) return -1;
        if (typeof va === 'number' && typeof vb === 'number') {
          return ascending ? va - vb : vb - va;
        }
        return ascending
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      }
      return 0;
    });
    return new PdDataFrame(sorted, this.columns);
  }

  reset_index(): PdDataFrame {
    return this.copy();
  }

  numericColumns(): string[] {
    return this.columns.filter((c) =>
      this.rows.some((r) => typeof r[c] === 'number' && !Number.isNaN(r[c] as number))
    );
  }

  describe(): PdDataFrame {
    const numCols = this.numericColumns();
    const metrics = ['count', 'mean', 'std', 'min', '25%', '50%', '75%', 'max'];
    const resultRows: Record<string, unknown>[] = metrics.map((metric) => {
      const row: Record<string, unknown> = { Metric: metric };
      for (const col of numCols) {
        const vals = this.rows
          .map((r) => r[col])
          .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
        if (metric === 'count') row[col] = vals.length;
        else if (metric === 'mean') row[col] = Number((vals.reduce((a, b) => a + b, 0) / Math.max(1, vals.length)).toFixed(2));
        else if (metric === 'std') row[col] = Number(calcStd(vals, 1).toFixed(2));
        else if (metric === 'min') row[col] = Number(Math.min(...vals).toFixed(2));
        else if (metric === '25%') row[col] = Number(calcPercentile(vals, 25).toFixed(2));
        else if (metric === '50%') row[col] = Number(calcMedian(vals).toFixed(2));
        else if (metric === '75%') row[col] = Number(calcPercentile(vals, 75).toFixed(2));
        else if (metric === 'max') row[col] = Number(Math.max(...vals).toFixed(2));
      }
      return row;
    });
    return new PdDataFrame(resultRows, ['Metric', ...numCols]);
  }

  corr(): PdDataFrame {
    const numCols = this.numericColumns();
    const colArrays = new Map<string, number[]>();
    for (const c of numCols) {
      colArrays.set(
        c,
        this.rows.map((r) => (typeof r[c] === 'number' ? (r[c] as number) : 0))
      );
    }
    const resultRows = numCols.map((rowCol) => {
      const rowObj: Record<string, unknown> = { Feature: rowCol };
      const xs = colArrays.get(rowCol) || [];
      for (const colCol of numCols) {
        const ys = colArrays.get(colCol) || [];
        rowObj[colCol] = rowCol === colCol ? 1.0 : calcPearson(xs, ys);
      }
      return rowObj;
    });
    return new PdDataFrame(resultRows, ['Feature', ...numCols]);
  }

  infoLines(): string[] {
    const colDesc = this.columns
      .map((c) => {
        const nonNull = this.rows.filter((r) => r[c] !== null && r[c] !== undefined).length;
        const sample = this.rows.find((r) => r[c] !== null && r[c] !== undefined)?.[c];
        const dtype =
          typeof sample === 'number'
            ? Number.isInteger(sample)
              ? 'int64'
              : 'float64'
            : typeof sample === 'boolean'
            ? 'bool'
            : 'object';
        return `${c} (${nonNull} non-null, ${dtype})`;
      })
      .join(', ');
    return [
      "<class 'pandas.core.frame.DataFrame'>",
      `RangeIndex: ${this.rows.length} entries, 0 to ${Math.max(0, this.rows.length - 1)}`,
      `Data columns (${this.columns.length}): ${colDesc}`,
    ];
  }

  groupby(by: string | string[]): PdGroupBy {
    const keys = Array.isArray(by) ? by : [by];
    for (const k of keys) {
      if (!this.columns.includes(k)) {
        throw new PyRuntimeError('KeyError', `'${k}'`);
      }
    }
    return new PdGroupBy(this, keys);
  }

  toTable(): { headers: string[]; rows: (string | number | null)[][] } {
    return {
      headers: [...this.columns],
      rows: this.rows.map((r) => this.columns.map((c) => formatCell(r[c]))),
    };
  }
}

class PdGroupBy {
  private groups = new Map<string, { keyValues: unknown[]; rows: Record<string, unknown>[] }>();

  constructor(
    public df: PdDataFrame,
    public keys: string[]
  ) {
    for (const row of df.rows) {
      const kVals = keys.map((k) => row[k] ?? null);
      const mapKey = kVals.map((v) => String(v)).join('||');
      const existing = this.groups.get(mapKey);
      if (existing) {
        existing.rows.push(row);
      } else {
        this.groups.set(mapKey, { keyValues: kVals, rows: [row] });
      }
    }
  }

  select(col: string): PdGroupBySeries {
    if (!this.df.columns.includes(col)) {
      throw new PyRuntimeError('KeyError', `'${col}'`);
    }
    return new PdGroupBySeries(this, col);
  }

  private applyFn(rows: Record<string, unknown>[], col: string, fnName: string): number {
    const nonNull = rows.map((r) => r[col]).filter((v) => v !== null && v !== undefined);
    if (fnName === 'count') return nonNull.length;
    if (fnName === 'nunique') return new Set(nonNull.map((v) => String(v))).size;
    const nums = nonNull.map((v) => Number(v)).filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return 0;
    if (fnName === 'sum') return Number(nums.reduce((a, b) => a + b, 0).toFixed(2));
    if (fnName === 'mean') return Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2));
    if (fnName === 'median') return Number(calcMedian(nums).toFixed(2));
    if (fnName === 'min') return Number(Math.min(...nums).toFixed(2));
    if (fnName === 'max') return Number(Math.max(...nums).toFixed(2));
    if (fnName === 'std') return Number(calcStd(nums, 1).toFixed(2));
    throw new PyRuntimeError('AttributeError', `Unsupported aggregation '${fnName}'`);
  }

  agg(specs: Record<string, [string, string]>): PdDataFrame {
    const outCols = [...this.keys, ...Object.keys(specs)];
    const outRows = Array.from(this.groups.values()).map((grp) => {
      const row: Record<string, unknown> = {};
      this.keys.forEach((k, idx) => {
        row[k] = grp.keyValues[idx];
      });
      for (const [alias, [col, fnName]] of Object.entries(specs)) {
        row[alias] = this.applyFn(grp.rows, col, fnName);
      }
      return row;
    });
    return new PdDataFrame(outRows, outCols);
  }

  aggregateAll(fnName: string): PdDataFrame {
    const numCols = this.df.numericColumns().filter((c) => !this.keys.includes(c));
    const specs: Record<string, [string, string]> = {};
    for (const c of numCols) specs[c] = [c, fnName];
    return this.agg(specs);
  }
}

class PdGroupBySeries {
  constructor(
    public gb: PdGroupBy,
    public col: string
  ) {}

  private run(fn: string): PdSeries {
    const df = this.gb.agg({ [this.col]: [this.col, fn] });
    const keyCol = this.gb.keys[0];
    return new PdSeries(
      df.rows.map((r) => r[this.col]),
      this.col,
      df.rows.map((r) => r[keyCol])
    );
  }

  sum() {
    return this.run('sum');
  }
  mean() {
    return this.run('mean');
  }
  median() {
    return this.run('median');
  }
  count() {
    return this.run('count');
  }
  min() {
    return this.run('min');
  }
  max() {
    return this.run('max');
  }
}

// --- Tokenizer ---

type TokType =
  | 'NEWLINE'
  | 'INDENT'
  | 'DEDENT'
  | 'NUMBER'
  | 'STRING'
  | 'FSTRING'
  | 'IDENT'
  | 'OP'
  | 'EOF';

interface Token {
  type: TokType;
  value: string;
  line: number;
}

const TWO_CHAR_OPS = new Set(['==', '!=', '<=', '>=', '//', '**', '+=', '-=', '*=', '/=']);
const SINGLE_CHARS = new Set([
  '+',
  '-',
  '*',
  '/',
  '%',
  '=',
  '<',
  '>',
  '(',
  ')',
  '[',
  ']',
  '{',
  '}',
  ',',
  ':',
  '.',
  '&',
  '|',
  '~',
]);

function tokenizePython(source: string): Token[] {
  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
  const tokens: Token[] = [];
  const indentStack = [0];
  let bracketDepth = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const rawLine = lines[lineIdx];
    const lineNum = lineIdx + 1;

    // Count leading spaces if not inside multi-line bracket
    let pos = 0;
    let indent = 0;
    while (pos < rawLine.length && (rawLine[pos] === ' ' || rawLine[pos] === '\t')) {
      indent += rawLine[pos] === '\t' ? 4 : 1;
      pos++;
    }

    // Blank or comment-only line
    if (pos >= rawLine.length || rawLine[pos] === '#') {
      continue;
    }

    if (bracketDepth === 0) {
      const top = indentStack[indentStack.length - 1];
      if (indent > top) {
        indentStack.push(indent);
        tokens.push({ type: 'INDENT', value: '', line: lineNum });
      } else if (indent < top) {
        while (indentStack.length > 1 && indent < indentStack[indentStack.length - 1]) {
          indentStack.pop();
          tokens.push({ type: 'DEDENT', value: '', line: lineNum });
        }
        if (indent !== indentStack[indentStack.length - 1]) {
          throw new PyRuntimeError(
            'IndentationError',
            'unindent does not match any outer indentation level',
            lineNum
          );
        }
      }
    }

    while (pos < rawLine.length) {
      const ch = rawLine[pos];
      if (ch === ' ' || ch === '\t') {
        pos++;
        continue;
      }
      if (ch === '#') {
        break;
      }

      // f-string or regular string
      if (
        (ch === 'f' || ch === 'F') &&
        (rawLine[pos + 1] === '"' || rawLine[pos + 1] === "'")
      ) {
        const quote = rawLine[pos + 1];
        pos += 2;
        let str = '';
        let closed = false;
        while (pos < rawLine.length) {
          if (rawLine[pos] === '\\' && pos + 1 < rawLine.length) {
            const next = rawLine[pos + 1];
            str += next === 'n' ? '\n' : next === 't' ? '\t' : next;
            pos += 2;
            continue;
          }
          if (rawLine[pos] === quote) {
            pos++;
            closed = true;
            break;
          }
          str += rawLine[pos++];
        }
        if (!closed) {
          throw new PyRuntimeError('SyntaxError', 'unterminated f-string literal', lineNum);
        }
        tokens.push({ type: 'FSTRING', value: str, line: lineNum });
        continue;
      }

      if (ch === '"' || ch === "'") {
        const quote = ch;
        pos++;
        let str = '';
        let closed = false;
        while (pos < rawLine.length) {
          if (rawLine[pos] === '\\' && pos + 1 < rawLine.length) {
            const next = rawLine[pos + 1];
            str += next === 'n' ? '\n' : next === 't' ? '\t' : next;
            pos += 2;
            continue;
          }
          if (rawLine[pos] === quote) {
            pos++;
            closed = true;
            break;
          }
          str += rawLine[pos++];
        }
        if (!closed) {
          throw new PyRuntimeError('SyntaxError', 'unterminated string literal', lineNum);
        }
        tokens.push({ type: 'STRING', value: str, line: lineNum });
        continue;
      }

      // Number
      if (/[0-9]/.test(ch)) {
        let numStr = '';
        while (pos < rawLine.length && /[0-9._]/.test(rawLine[pos])) {
          if (rawLine[pos] !== '_') numStr += rawLine[pos];
          pos++;
        }
        tokens.push({ type: 'NUMBER', value: numStr, line: lineNum });
        continue;
      }

      // Identifier
      if (/[a-zA-Z_]/.test(ch)) {
        let ident = '';
        while (pos < rawLine.length && /[a-zA-Z0-9_]/.test(rawLine[pos])) {
          ident += rawLine[pos++];
        }
        tokens.push({ type: 'IDENT', value: ident, line: lineNum });
        continue;
      }

      // Two-char operator
      const two = rawLine.slice(pos, pos + 2);
      if (TWO_CHAR_OPS.has(two)) {
        tokens.push({ type: 'OP', value: two, line: lineNum });
        pos += 2;
        continue;
      }

      if (SINGLE_CHARS.has(ch)) {
        if (ch === '(' || ch === '[' || ch === '{') bracketDepth++;
        if (ch === ')' || ch === ']' || ch === '}') bracketDepth = Math.max(0, bracketDepth - 1);
        tokens.push({ type: 'OP', value: ch, line: lineNum });
        pos++;
        continue;
      }

      throw new PyRuntimeError('SyntaxError', `unexpected character '${ch}'`, lineNum);
    }

    if (bracketDepth === 0) {
      tokens.push({ type: 'NEWLINE', value: '\n', line: lineNum });
    }
  }

  if (bracketDepth > 0) {
    throw new PyRuntimeError('SyntaxError', 'unclosed bracket or parenthesis', lines.length);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: 'DEDENT', value: '', line: lines.length });
  }
  tokens.push({ type: 'EOF', value: '', line: lines.length });
  return tokens;
}

// --- AST ---

type Expr =
  | { kind: 'lit'; value: unknown }
  | { kind: 'fstring'; raw: string }
  | { kind: 'var'; name: string }
  | { kind: 'list'; items: Expr[] }
  | { kind: 'tuple'; items: Expr[] }
  | { kind: 'dict'; entries: { key: Expr; value: Expr }[] }
  | { kind: 'listcomp'; expr: Expr; target: string; iter: Expr; cond?: Expr }
  | { kind: 'unary'; op: string; arg: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr }
  | { kind: 'ternary'; test: Expr; cons: Expr; alt: Expr }
  | { kind: 'attr'; obj: Expr; prop: string }
  | { kind: 'index'; obj: Expr; key: Expr }
  | { kind: 'slice'; start: Expr | null; stop: Expr | null; step: Expr | null }
  | { kind: 'call'; fn: Expr; args: { name?: string; expr: Expr }[] }
  | { kind: 'lambda'; params: string[]; body: Expr };

type Stmt =
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'assign'; target: Expr; op: string; value: Expr; line: number }
  | { kind: 'if'; branches: { test: Expr; body: Stmt[] }[]; elseBody?: Stmt[]; line: number }
  | { kind: 'for'; targets: string[]; iter: Expr; body: Stmt[]; line: number }
  | { kind: 'while'; test: Expr; body: Stmt[]; line: number }
  | { kind: 'def'; name: string; params: string[]; body: Stmt[]; line: number }
  | { kind: 'return'; value?: Expr; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'pass'; line: number }
  | { kind: 'assert'; test: Expr; msg?: Expr; line: number }
  | { kind: 'import'; module: string; alias?: string; line: number };

class Parser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek(offset = 0): Token {
    return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
  }
  private consume(): Token {
    return this.tokens[this.pos++] || this.tokens[this.tokens.length - 1];
  }
  private matchOp(op: string): boolean {
    if (this.peek().type === 'OP' && this.peek().value === op) {
      this.consume();
      return true;
    }
    return false;
  }
  private matchIdent(kw: string): boolean {
    if (this.peek().type === 'IDENT' && this.peek().value === kw) {
      this.consume();
      return true;
    }
    return false;
  }
  private expectOp(op: string): void {
    if (!this.matchOp(op)) {
      throw new PyRuntimeError('SyntaxError', `expected '${op}'`, this.peek().line);
    }
  }
  private skipNewlines(): void {
    while (this.peek().type === 'NEWLINE') this.consume();
  }

  parseProgram(): Stmt[] {
    const stmts: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'EOF') {
      stmts.push(this.parseStmt());
      this.skipNewlines();
    }
    return stmts;
  }

  private parseBlock(): Stmt[] {
    this.expectOp(':');
    if (this.peek().type !== 'NEWLINE') {
      // Single-line inline suite (e.g. if x > 0: print(x))
      const single = this.parseSimpleStmt();
      if (this.peek().type === 'NEWLINE') this.consume();
      return [single];
    }
    this.skipNewlines();
    if (this.peek().type !== 'INDENT') {
      throw new PyRuntimeError('IndentationError', 'expected an indented block', this.peek().line);
    }
    this.consume(); // INDENT
    const body: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'DEDENT' && this.peek().type !== 'EOF') {
      body.push(this.parseStmt());
      this.skipNewlines();
    }
    if (this.peek().type === 'DEDENT') this.consume();
    return body;
  }

  private parseStmt(): Stmt {
    const tok = this.peek();
    if (tok.type === 'IDENT') {
      if (tok.value === 'if') return this.parseIf();
      if (tok.value === 'for') return this.parseFor();
      if (tok.value === 'while') return this.parseWhile();
      if (tok.value === 'def') return this.parseDef();
    }
    const simple = this.parseSimpleStmt();
    if (this.peek().type === 'NEWLINE') this.consume();
    return simple;
  }

  private parseSimpleStmt(): Stmt {
    const tok = this.peek();
    const line = tok.line;
    if (tok.type === 'IDENT') {
      if (tok.value === 'return') {
        this.consume();
        if (this.peek().type === 'NEWLINE' || this.peek().type === 'EOF') {
          return { kind: 'return', line };
        }
        return { kind: 'return', value: this.parseTupleOrExpr(), line };
      }
      if (tok.value === 'break') {
        this.consume();
        return { kind: 'break', line };
      }
      if (tok.value === 'continue') {
        this.consume();
        return { kind: 'continue', line };
      }
      if (tok.value === 'pass') {
        this.consume();
        return { kind: 'pass', line };
      }
      if (tok.value === 'assert') {
        this.consume();
        const test = this.parseExpr();
        let msg: Expr | undefined;
        if (this.matchOp(',')) msg = this.parseExpr();
        return { kind: 'assert', test, msg, line };
      }
      if (tok.value === 'import') {
        this.consume();
        const mod = this.consume().value;
        let alias: string | undefined;
        if (this.matchIdent('as')) {
          alias = this.consume().value;
        }
        // Skip optional comma-separated imports like `import a, b`
        while (this.matchOp(',')) {
          this.consume();
          if (this.matchIdent('as')) this.consume();
        }
        return { kind: 'import', module: mod, alias, line };
      }
      if (tok.value === 'from') {
        this.consume();
        while (
          this.peek().type !== 'NEWLINE' &&
          this.peek().type !== 'EOF'
        ) {
          this.consume();
        }
        return { kind: 'pass', line };
      }
    }

    const lhs = this.parseTupleOrExpr();
    const next = this.peek();
    if (
      next.type === 'OP' &&
      ['=', '+=', '-=', '*=', '/='].includes(next.value)
    ) {
      const op = this.consume().value;
      const rhs = this.parseTupleOrExpr();
      return { kind: 'assign', target: lhs, op, value: rhs, line };
    }
    return { kind: 'expr', expr: lhs, line };
  }

  private parseIf(): Stmt {
    const line = this.consume().line; // if
    const branches: { test: Expr; body: Stmt[] }[] = [];
    const firstTest = this.parseExpr();
    const firstBody = this.parseBlock();
    branches.push({ test: firstTest, body: firstBody });
    this.skipNewlines();
    while (this.matchIdent('elif')) {
      const test = this.parseExpr();
      const body = this.parseBlock();
      branches.push({ test, body });
      this.skipNewlines();
    }
    let elseBody: Stmt[] | undefined;
    if (this.matchIdent('else')) {
      elseBody = this.parseBlock();
    }
    return { kind: 'if', branches, elseBody, line };
  }

  private parseFor(): Stmt {
    const line = this.consume().line; // for
    const targets: string[] = [this.consume().value];
    while (this.matchOp(',')) {
      targets.push(this.consume().value);
    }
    if (!this.matchIdent('in')) {
      throw new PyRuntimeError('SyntaxError', "expected 'in' in for loop", line);
    }
    const iter = this.parseTupleOrExpr();
    const body = this.parseBlock();
    return { kind: 'for', targets, iter, body, line };
  }

  private parseWhile(): Stmt {
    const line = this.consume().line; // while
    const test = this.parseExpr();
    const body = this.parseBlock();
    return { kind: 'while', test, body, line };
  }

  private parseDef(): Stmt {
    const line = this.consume().line; // def
    const name = this.consume().value;
    this.expectOp('(');
    const params: string[] = [];
    while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
      params.push(this.consume().value);
      if (this.matchOp('=')) {
        this.parseExpr(); // skip default for simple parser
      }
      if (!this.matchOp(',')) break;
    }
    this.expectOp(')');
    const body = this.parseBlock();
    return { kind: 'def', name, params, body, line };
  }

  private parseTupleOrExpr(): Expr {
    const first = this.parseExpr();
    if (!this.matchOp(',')) return first;
    const items: Expr[] = [first];
    while (
      this.peek().type !== 'NEWLINE' &&
      this.peek().type !== 'EOF' &&
      !(this.peek().type === 'OP' && ['=', '+=', '-=', '*=', '/=', ')'].includes(this.peek().value))
    ) {
      items.push(this.parseExpr());
      if (!this.matchOp(',')) break;
    }
    return { kind: 'tuple', items };
  }

  private parseExpr(): Expr {
    if (this.matchIdent('lambda')) {
      const params: string[] = [];
      if (!(this.peek().type === 'OP' && this.peek().value === ':')) {
        params.push(this.consume().value);
        while (this.matchOp(',')) params.push(this.consume().value);
      }
      this.expectOp(':');
      const body = this.parseExpr();
      return { kind: 'lambda', params, body };
    }
    const expr = this.parseOr();
    if (this.matchIdent('if')) {
      const test = this.parseOr();
      if (!this.matchIdent('else')) {
        throw new PyRuntimeError('SyntaxError', "expected 'else' in conditional expression", this.peek().line);
      }
      const alt = this.parseExpr();
      return { kind: 'ternary', test, cons: expr, alt };
    }
    return expr;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.matchIdent('or') || this.matchOp('|')) {
      const op = this.tokens[this.pos - 1].value;
      left = { kind: 'binary', op, left, right: this.parseAnd() };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseNot();
    while (this.matchIdent('and') || this.matchOp('&')) {
      const op = this.tokens[this.pos - 1].value;
      left = { kind: 'binary', op, left, right: this.parseNot() };
    }
    return left;
  }

  private parseNot(): Expr {
    if (this.matchIdent('not') || this.matchOp('~')) {
      const op = this.tokens[this.pos - 1].value;
      return { kind: 'unary', op, arg: this.parseNot() };
    }
    return this.parseComparison();
  }

  private parseComparison(): Expr {
    let left = this.parseAdd();
    while (true) {
      const t = this.peek();
      if (t.type === 'OP' && ['==', '!=', '<', '<=', '>', '>='].includes(t.value)) {
        const op = this.consume().value;
        left = { kind: 'binary', op, left, right: this.parseAdd() };
      } else if (t.type === 'IDENT' && t.value === 'in') {
        this.consume();
        left = { kind: 'binary', op: 'in', left, right: this.parseAdd() };
      } else if (
        t.type === 'IDENT' &&
        t.value === 'not' &&
        this.peek(1).type === 'IDENT' &&
        this.peek(1).value === 'in'
      ) {
        this.consume();
        this.consume();
        left = { kind: 'binary', op: 'not in', left, right: this.parseAdd() };
      } else if (t.type === 'IDENT' && t.value === 'is') {
        this.consume();
        const negated = this.matchIdent('not');
        left = { kind: 'binary', op: negated ? 'is not' : 'is', left, right: this.parseAdd() };
      } else {
        break;
      }
    }
    return left;
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.consume().value;
      left = { kind: 'binary', op, left, right: this.parseMul() };
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parseUnary();
    while (
      this.peek().type === 'OP' &&
      ['*', '/', '//', '%'].includes(this.peek().value)
    ) {
      const op = this.consume().value;
      left = { kind: 'binary', op, left, right: this.parseUnary() };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.peek().type === 'OP' && (this.peek().value === '-' || this.peek().value === '+')) {
      const op = this.consume().value;
      return { kind: 'unary', op, arg: this.parseUnary() };
    }
    return this.parsePow();
  }

  private parsePow(): Expr {
    let left = this.parsePostfix();
    if (this.matchOp('**')) {
      return { kind: 'binary', op: '**', left, right: this.parseUnary() };
    }
    return left;
  }

  private parsePostfix(): Expr {
    let obj = this.parsePrimary();
    while (true) {
      if (this.matchOp('.')) {
        const prop = this.consume().value;
        obj = { kind: 'attr', obj, prop };
      } else if (this.matchOp('(')) {
        const args: { name?: string; expr: Expr }[] = [];
        while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
          if (
            this.peek().type === 'IDENT' &&
            this.peek(1).type === 'OP' &&
            this.peek(1).value === '='
          ) {
            const kw = this.consume().value;
            this.consume(); // =
            args.push({ name: kw, expr: this.parseExpr() });
          } else {
            args.push({ expr: this.parseExpr() });
          }
          if (!this.matchOp(',')) break;
        }
        this.expectOp(')');
        obj = { kind: 'call', fn: obj, args };
      } else if (this.matchOp('[')) {
        const keyExpr = this.parseSubscript();
        this.expectOp(']');
        obj = { kind: 'index', obj, key: keyExpr };
      } else {
        break;
      }
    }
    return obj;
  }

  private parseSubscript(): Expr {
    if (this.matchOp(':')) {
      const stop =
        this.peek().type === 'OP' && (this.peek().value === ']' || this.peek().value === ':')
          ? null
          : this.parseExpr();
      let step: Expr | null = null;
      if (this.matchOp(':')) {
        step =
          this.peek().type === 'OP' && this.peek().value === ']' ? null : this.parseExpr();
      }
      return { kind: 'slice', start: null, stop, step };
    }
    const first = this.parseExpr();
    if (this.matchOp(':')) {
      const stop =
        this.peek().type === 'OP' && (this.peek().value === ']' || this.peek().value === ':')
          ? null
          : this.parseExpr();
      let step: Expr | null = null;
      if (this.matchOp(':')) {
        step =
          this.peek().type === 'OP' && this.peek().value === ']' ? null : this.parseExpr();
      }
      return { kind: 'slice', start: first, stop, step };
    }
    if (this.matchOp(',')) {
      const items = [first];
      while (!(this.peek().type === 'OP' && this.peek().value === ']')) {
        items.push(this.parseExpr());
        if (!this.matchOp(',')) break;
      }
      return { kind: 'tuple', items };
    }
    return first;
  }

  private parsePrimary(): Expr {
    const tok = this.peek();
    if (tok.type === 'NUMBER') {
      this.consume();
      return { kind: 'lit', value: Number(tok.value) };
    }
    if (tok.type === 'STRING') {
      this.consume();
      return { kind: 'lit', value: tok.value };
    }
    if (tok.type === 'FSTRING') {
      this.consume();
      return { kind: 'fstring', raw: tok.value };
    }
    if (tok.type === 'IDENT') {
      this.consume();
      if (tok.value === 'True') return { kind: 'lit', value: true };
      if (tok.value === 'False') return { kind: 'lit', value: false };
      if (tok.value === 'None') return { kind: 'lit', value: null };
      return { kind: 'var', name: tok.value };
    }
    if (this.matchOp('(')) {
      if (this.matchOp(')')) return { kind: 'tuple', items: [] };
      const first = this.parseExpr();
      if (this.matchOp(',')) {
        const items = [first];
        while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
          items.push(this.parseExpr());
          if (!this.matchOp(',')) break;
        }
        this.expectOp(')');
        return { kind: 'tuple', items };
      }
      this.expectOp(')');
      return first;
    }
    if (this.matchOp('[')) {
      if (this.matchOp(']')) return { kind: 'list', items: [] };
      const first = this.parseExpr();
      if (this.matchIdent('for')) {
        const target = this.consume().value;
        if (!this.matchIdent('in')) {
          throw new PyRuntimeError('SyntaxError', "expected 'in' in list comprehension", tok.line);
        }
        const iter = this.parseOr();
        let cond: Expr | undefined;
        if (this.matchIdent('if')) cond = this.parseExpr();
        this.expectOp(']');
        return { kind: 'listcomp', expr: first, target, iter, cond };
      }
      const items = [first];
      while (this.matchOp(',')) {
        if (this.peek().type === 'OP' && this.peek().value === ']') break;
        items.push(this.parseExpr());
      }
      this.expectOp(']');
      return { kind: 'list', items };
    }
    if (this.matchOp('{')) {
      if (this.matchOp('}')) return { kind: 'dict', entries: [] };
      const entries: { key: Expr; value: Expr }[] = [];
      while (!(this.peek().type === 'OP' && this.peek().value === '}')) {
        const key = this.parseExpr();
        this.expectOp(':');
        const value = this.parseExpr();
        entries.push({ key, value });
        if (!this.matchOp(',')) break;
      }
      this.expectOp('}');
      return { kind: 'dict', entries };
    }
    throw new PyRuntimeError('SyntaxError', `unexpected token '${tok.value || tok.type}'`, tok.line);
  }
}

// --- Evaluator ---

class BreakSignal {}
class ContinueSignal {}
class ReturnSignal {
  constructor(public value: unknown) {}
}

type Env = Map<string, unknown>;

function toIterable(val: unknown): unknown[] {
  if (Array.isArray(val)) return val;
  if (val instanceof PyTuple) return val.items;
  if (val instanceof NpArray) return val.data;
  if (val instanceof PdSeries) return val.data;
  if (val instanceof PySet) return val.valuesList;
  if (val instanceof PyDict) return val.keys();
  if (typeof val === 'string') return val.split('');
  throw new PyRuntimeError('TypeError', `'${typeof val}' object is not iterable`);
}

function pyRepr(val: unknown): string {
  if (val === null || val === undefined) return 'None';
  if (typeof val === 'boolean') return val ? 'True' : 'False';
  if (typeof val === 'number') return String(val);
  if (typeof val === 'string') return val;
  if (Array.isArray(val)) return `[${val.map((v) => (typeof v === 'string' ? `'${v}'` : pyRepr(v))).join(', ')}]`;
  if (val instanceof PyTuple) return `(${val.items.map((v) => (typeof v === 'string' ? `'${v}'` : pyRepr(v))).join(', ')})`;
  if (val instanceof NpArray) {
    return `array([${val.data.map((v) => (typeof v === 'string' ? `'${v}'` : pyRepr(v))).join(', ')}])`;
  }
  if (val instanceof PyDict) {
    const parts = Array.from(val.map.values()).map(
      (e) => `${typeof e.key === 'string' ? `'${e.key}'` : pyRepr(e.key)}: ${typeof e.value === 'string' ? `'${e.value}'` : pyRepr(e.value)}`
    );
    return `{${parts.join(', ')}}`;
  }
  if (val instanceof PdDataFrame) {
    return `DataFrame(${val.rows.length} rows x ${val.columns.length} cols)`;
  }
  if (val instanceof PdSeries) {
    return `Series(${val.data.length} items)`;
  }
  return String(val);
}

function formatWithSpec(val: unknown, spec: string): string {
  if (!spec) return pyRepr(val);
  const comma = spec.includes(',');
  const pctMatch = spec.match(/\.(\d+)%$/);
  if (pctMatch && typeof val === 'number') {
    const decimals = Number(pctMatch[1]);
    return `${(val * 100).toFixed(decimals)}%`;
  }
  const floatMatch = spec.match(/\.(\d+)f$/);
  if (floatMatch && typeof val === 'number') {
    const decimals = Number(floatMatch[1]);
    if (comma) {
      return val.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      });
    }
    return val.toFixed(decimals);
  }
  if (comma && typeof val === 'number') {
    return val.toLocaleString('en-US');
  }
  return pyRepr(val);
}

export function executePythonCode(code: string): PythonRunResult {
  const startMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const logs: string[] = [];
  let lastTable: { headers: string[]; rows: (string | number | null)[][] } | undefined;
  let stepCount = 0;
  const MAX_STEPS = 50000;

  const tick = (line?: number) => {
    stepCount++;
    if (stepCount > MAX_STEPS) {
      throw new PyRuntimeError(
        'TimeoutError',
        'Execution exceeded maximum step limit (possible infinite loop).',
        line
      );
    }
  };

  try {
    const tokens = tokenizePython(code);
    const parser = new Parser(tokens);
    const stmts = parser.parseProgram();

    const ordersDf = new PdDataFrame(
      SAMPLE_ORDERS.map((r) => ({ ...r }))
    );
    const churnDf = new PdDataFrame(
      DIRTY_CHURN_ROWS.map((r) => ({ ...r }))
    );
    // Clean churn_df convenience alias matching Module 8 preset
    const deduped = churnDf.drop_duplicates(['customer_id']);
    const medAge = deduped.col('age').median();
    const validSpends = deduped.col('monthly_spend').data.filter((v): v is number => typeof v === 'number' && v < 1000);
    const medSpend = calcMedian(validSpends);
    const medTenure = deduped.col('tenure_months').median();
    deduped.setColumn('age', deduped.col('age').fillna(medAge));
    deduped.setColumn('monthly_spend', deduped.col('monthly_spend').fillna(medSpend).clip(null, 400));
    deduped.setColumn('tenure_months', deduped.col('tenure_months').fillna(medTenure));

    const npModule = {
      array: (arg: unknown) => {
        if (arg instanceof PdSeries) return new NpArray([...arg.data]);
        if (arg instanceof NpArray) return new NpArray([...arg.data]);
        if (Array.isArray(arg)) return new NpArray([...arg]);
        throw new PyRuntimeError('TypeError', 'np.array expects a list or Series');
      },
      mean: (a: unknown) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return arr.mean();
      },
      median: (a: unknown) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return calcMedian(arr.toNums());
      },
      std: (a: unknown) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return arr.std();
      },
      var: (a: unknown) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        const s = arr.std();
        return s * s;
      },
      sum: (a: unknown) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return arr.sum();
      },
      min: (a: unknown) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return arr.min();
      },
      max: (a: unknown) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return arr.max();
      },
      percentile: (a: unknown, q: number) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return calcPercentile(arr.toNums(), Number(q));
      },
      quantile: (a: unknown, q: number) => {
        const arr = a instanceof NpArray ? a : a instanceof PdSeries ? new NpArray(a.data) : new NpArray(toIterable(a));
        return calcPercentile(arr.toNums(), Number(q) * 100);
      },
      where: (cond: unknown, a: unknown, b: unknown) => {
        const mask = toIterable(cond).map((v) => Boolean(v));
        const arrA = Array.isArray(a) || a instanceof NpArray || a instanceof PdSeries ? toIterable(a) : null;
        const arrB = Array.isArray(b) || b instanceof NpArray || b instanceof PdSeries ? toIterable(b) : null;
        return new NpArray(
          mask.map((m, idx) => (m ? (arrA ? arrA[idx] : a) : arrB ? arrB[idx] : b))
        );
      },
      arange: (start: number, stop?: number, step = 1) => {
        const s = stop === undefined ? 0 : start;
        const e = stop === undefined ? start : stop;
        const out: number[] = [];
        for (let x = s; step > 0 ? x < e : x > e; x += step) {
          out.push(Number(x.toFixed(10)));
          if (out.length > 5000) break;
        }
        return new NpArray(out);
      },
      linspace: (start: number, stop: number, num = 50) => {
        const n = Math.max(1, Math.round(num));
        if (n === 1) return new NpArray([start]);
        const step = (stop - start) / (n - 1);
        return new NpArray(Array.from({ length: n }, (_, i) => Number((start + i * step).toFixed(6))));
      },
      zeros: (n: number) => new NpArray(Array(Math.max(0, Math.round(n))).fill(0)),
      ones: (n: number) => new NpArray(Array(Math.max(0, Math.round(n))).fill(1)),
      round: (val: unknown, decimals = 0) => {
        const factor = Math.pow(10, decimals);
        if (val instanceof NpArray || val instanceof PdSeries) {
          return new NpArray(val.data.map((x) => Math.round(Number(x) * factor) / factor));
        }
        return Math.round(Number(val) * factor) / factor;
      },
      sqrt: (val: unknown) =>
        val instanceof NpArray || val instanceof PdSeries
          ? new NpArray(val.data.map((x) => Math.sqrt(Number(x))))
          : Math.sqrt(Number(val)),
      abs: (val: unknown) =>
        val instanceof NpArray || val instanceof PdSeries
          ? new NpArray(val.data.map((x) => Math.abs(Number(x))))
          : Math.abs(Number(val)),
    };

    const pdModule = {
      DataFrame: (data: unknown) => {
        if (data instanceof PyDict) {
          const cols = data.keys().map((k) => String(k));
          const maxLen = Math.max(
            0,
            ...cols.map((c) => {
              const v = data.get(c);
              return Array.isArray(v) || v instanceof NpArray || v instanceof PdSeries
                ? toIterable(v).length
                : 1;
            })
          );
          const rows: Record<string, unknown>[] = [];
          for (let i = 0; i < maxLen; i++) {
            const r: Record<string, unknown> = {};
            for (const c of cols) {
              const v = data.get(c);
              r[c] = Array.isArray(v) || v instanceof NpArray || v instanceof PdSeries ? toIterable(v)[i] ?? null : v;
            }
            rows.push(r);
          }
          return new PdDataFrame(rows, cols);
        }
        if (Array.isArray(data)) {
          const rows = data.map((item) => {
            if (item instanceof PyDict) {
              const r: Record<string, unknown> = {};
              for (const k of item.keys()) r[String(k)] = item.get(k);
              return r;
            }
            return { value: item };
          });
          return new PdDataFrame(rows);
        }
        throw new PyRuntimeError('TypeError', 'pd.DataFrame expects a dict of lists or list of dicts');
      },
      Series: (data: unknown, name = '') => new PdSeries(toIterable(data), String(name)),
    };

    const mathModule = {
      sqrt: Math.sqrt,
      pow: Math.pow,
      floor: Math.floor,
      ceil: Math.ceil,
      log: Math.log,
      log10: Math.log10,
      abs: Math.abs,
      pi: Math.PI,
      e: Math.E,
    };

    const globalEnv: Env = new Map<string, unknown>([
      ['df', ordersDf],
      ['churn_df', churnDf],
      ['churn_clean', deduped],
      ['np', npModule],
      ['numpy', npModule],
      ['pd', pdModule],
      ['pandas', pdModule],
      ['math', mathModule],
      ['print', (...args: unknown[]) => {
        logs.push(args.map((a) => pyRepr(a)).join(' '));
        return null;
      }],
      ['len', (v: unknown) => {
        if (v instanceof PdDataFrame) return v.rows.length;
        if (v instanceof PdSeries || v instanceof NpArray) return v.data.length;
        if (v instanceof PyTuple) return v.items.length;
        if (v instanceof PyDict) return v.map.size;
        if (v instanceof PySet) return v.valuesList.length;
        if (Array.isArray(v) || typeof v === 'string') return v.length;
        throw new PyRuntimeError('TypeError', `object of type '${typeof v}' has no len()`);
      }],
      ['sum', (v: unknown) => toIterable(v).reduce<number>((a, b) => a + Number(b), 0)],
      ['min', (...args: unknown[]) => {
        const items = args.length === 1 ? toIterable(args[0]) : args;
        return Math.min(...items.map(Number));
      }],
      ['max', (...args: unknown[]) => {
        const items = args.length === 1 ? toIterable(args[0]) : args;
        return Math.max(...items.map(Number));
      }],
      ['abs', (v: unknown) => Math.abs(Number(v))],
      ['round', (v: unknown, d = 0) => {
        const f = Math.pow(10, Number(d));
        return Math.round(Number(v) * f) / f;
      }],
      ['int', (v: unknown) => {
        const n = typeof v === 'boolean' ? (v ? 1 : 0) : parseInt(String(v), 10);
        if (Number.isNaN(n)) throw new PyRuntimeError('ValueError', `invalid literal for int(): '${v}'`);
        return n;
      }],
      ['float', (v: unknown) => {
        const n = Number(v);
        if (Number.isNaN(n)) throw new PyRuntimeError('ValueError', `could not convert string to float: '${v}'`);
        return n;
      }],
      ['str', (v: unknown) => pyRepr(v)],
      ['bool', (v: unknown) => Boolean(v)],
      ['list', (v?: unknown) => (v === undefined ? [] : [...toIterable(v)])],
      ['set', (v?: unknown) => new PySet(v === undefined ? [] : toIterable(v))],
      ['dict', () => new PyDict()],
      ['sorted', (v: unknown, ...rest: unknown[]) => {
        let reverse = false;
        for (const r of rest) {
          if (r instanceof KwArg && r.name === 'reverse') reverse = Boolean(r.value);
        }
        const arr = [...toIterable(v)].sort((a, b) =>
          typeof a === 'number' && typeof b === 'number'
            ? a - b
            : String(a).localeCompare(String(b))
        );
        return reverse ? arr.reverse() : arr;
      }],
      ['range', (a: number, b?: number, step = 1) => {
        const start = b === undefined ? 0 : Number(a);
        const stop = b === undefined ? Number(a) : Number(b);
        const s = Number(step);
        if (s === 0) throw new PyRuntimeError('ValueError', 'range() arg 3 must not be zero');
        const out: number[] = [];
        for (let i = start; s > 0 ? i < stop : i > stop; i += s) {
          out.push(i);
          if (out.length > 10000) break;
        }
        return out;
      }],
      ['enumerate', (v: unknown, start = 0) => toIterable(v).map((item, idx) => new PyTuple([Number(start) + idx, item]))],
      ['zip', (...iters: unknown[]) => {
        const arrays = iters.map(toIterable);
        const minLen = Math.min(...arrays.map((a) => a.length));
        return Array.from({ length: minLen }, (_, i) => new PyTuple(arrays.map((a) => a[i])));
      }],
      ['all', (v: unknown) => toIterable(v).every(Boolean)],
      ['any', (v: unknown) => toIterable(v).some(Boolean)],
      ['type', (v: unknown) => {
        if (v instanceof PdDataFrame) return "<class 'pandas.DataFrame'>";
        if (v instanceof PdSeries) return "<class 'pandas.Series'>";
        if (v instanceof NpArray) return "<class 'numpy.ndarray'>";
        if (Array.isArray(v)) return "<class 'list'>";
        if (v === null) return "<class 'NoneType'>";
        return `<class '${typeof v}'>`;
      }],
    ]);

    const lookupVar = (name: string, env: Env): unknown => {
      if (env.has(name)) return env.get(name);
      if (globalEnv.has(name)) return globalEnv.get(name);
      throw new PyRuntimeError('NameError', `name '${name}' is not defined`);
    };

    const callMethod = (obj: unknown, prop: string, posArgs: unknown[], kwArgs: Record<string, unknown>): unknown => {
      if (obj instanceof PdDataFrame) {
        if (prop === 'head') return obj.head(posArgs[0] !== undefined ? Number(posArgs[0]) : 5);
        if (prop === 'tail') return obj.tail(posArgs[0] !== undefined ? Number(posArgs[0]) : 5);
        if (prop === 'copy') return obj.copy();
        if (prop === 'describe') return obj.describe();
        if (prop === 'corr') return obj.corr();
        if (prop === 'info') {
          obj.infoLines().forEach((line) => logs.push(line));
          return null;
        }
        if (prop === 'isna' || prop === 'isnull') return obj.isna();
        if (prop === 'sum') return obj.sum();
        if (prop === 'mean') return obj.mean();
        if (prop === 'duplicated') {
          const subset = (kwArgs.subset ?? posArgs[0]) as unknown;
          return obj.duplicated(subset ? toIterable(subset).map(String) : undefined);
        }
        if (prop === 'drop_duplicates') {
          const subset = (kwArgs.subset ?? posArgs[0]) as unknown;
          return obj.drop_duplicates(subset ? toIterable(subset).map(String) : undefined);
        }
        if (prop === 'dropna') return obj.dropna();
        if (prop === 'fillna') return obj.fillna(posArgs[0] ?? kwArgs.value ?? 0);
        if (prop === 'sort_values') {
          const by = (kwArgs.by ?? posArgs[0]) as string | string[];
          const asc = kwArgs.ascending !== undefined ? Boolean(kwArgs.ascending) : true;
          return obj.sort_values(Array.isArray(by) ? by.map(String) : String(by), asc);
        }
        if (prop === 'reset_index') return obj.reset_index();
        if (prop === 'groupby') {
          const by = posArgs[0] ?? kwArgs.by;
          return obj.groupby(Array.isArray(by) ? by.map(String) : String(by));
        }
        throw new PyRuntimeError('AttributeError', `'DataFrame' object has no attribute '${prop}'`);
      }

      if (obj instanceof PdGroupBy) {
        if (prop === 'agg') {
          const specs: Record<string, [string, string]> = {};
          if (posArgs[0] instanceof PyDict) {
            for (const k of posArgs[0].keys()) {
              const v = posArgs[0].get(k);
              specs[String(k)] = [String(k), String(v)];
            }
          }
          for (const [alias, tup] of Object.entries(kwArgs)) {
            if (tup instanceof PyTuple && tup.items.length >= 2) {
              specs[alias] = [String(tup.items[0]), String(tup.items[1])];
            } else if (Array.isArray(tup) && tup.length >= 2) {
              specs[alias] = [String(tup[0]), String(tup[1])];
            }
          }
          return obj.agg(specs);
        }
        if (['sum', 'mean', 'median', 'count', 'min', 'max'].includes(prop)) {
          return obj.aggregateAll(prop);
        }
        throw new PyRuntimeError('AttributeError', `'DataFrameGroupBy' object has no attribute '${prop}'`);
      }

      if (obj instanceof PdGroupBySeries) {
        if (prop === 'sum') return obj.sum();
        if (prop === 'mean') return obj.mean();
        if (prop === 'median') return obj.median();
        if (prop === 'count') return obj.count();
        if (prop === 'min') return obj.min();
        if (prop === 'max') return obj.max();
        throw new PyRuntimeError('AttributeError', `'SeriesGroupBy' object has no attribute '${prop}'`);
      }

      if (obj instanceof PdSeries) {
        if (prop === 'sum') return obj.sum();
        if (prop === 'mean') return obj.mean();
        if (prop === 'median') return obj.median();
        if (prop === 'min') return obj.min();
        if (prop === 'max') return obj.max();
        if (prop === 'std') return obj.std();
        if (prop === 'count') return obj.count();
        if (prop === 'nunique') return obj.nunique();
        if (prop === 'unique') return obj.unique();
        if (prop === 'isna' || prop === 'isnull') return obj.isna();
        if (prop === 'notna' || prop === 'notnull') return obj.notna();
        if (prop === 'fillna') return obj.fillna(posArgs[0] ?? kwArgs.value ?? 0);
        if (prop === 'clip') {
          const lower = (kwArgs.lower ?? posArgs[0] ?? null) as number | null;
          const upper = (kwArgs.upper ?? posArgs[1] ?? null) as number | null;
          return obj.clip(lower, upper);
        }
        if (prop === 'all') return obj.all();
        if (prop === 'any') return obj.any();
        if (prop === 'tolist') return obj.tolist();
        if (prop === 'head') return obj.head(posArgs[0] !== undefined ? Number(posArgs[0]) : 5);
        if (prop === 'value_counts') return obj.value_counts();
        throw new PyRuntimeError('AttributeError', `'Series' object has no attribute '${prop}'`);
      }

      if (obj instanceof NpArray) {
        if (prop === 'sum') return obj.sum();
        if (prop === 'mean') return obj.mean();
        if (prop === 'min') return obj.min();
        if (prop === 'max') return obj.max();
        if (prop === 'std') return obj.std();
        if (prop === 'tolist') return obj.tolist();
        throw new PyRuntimeError('AttributeError', `'ndarray' object has no attribute '${prop}'`);
      }

      if (typeof obj === 'string') {
        if (prop === 'upper') return obj.toUpperCase();
        if (prop === 'lower') return obj.toLowerCase();
        if (prop === 'strip') return obj.trim();
        if (prop === 'split') return obj.split(posArgs[0] !== undefined ? String(posArgs[0]) : ' ');
        if (prop === 'join') return toIterable(posArgs[0]).map(String).join(obj);
        if (prop === 'replace') return obj.split(String(posArgs[0])).join(String(posArgs[1] ?? ''));
        if (prop === 'startswith') return obj.startsWith(String(posArgs[0]));
        if (prop === 'endswith') return obj.endsWith(String(posArgs[0]));
        if (prop === 'title') {
          return obj.replace(/\b\w/g, (c) => c.toUpperCase());
        }
      }

      if (Array.isArray(obj)) {
        if (prop === 'append') {
          obj.push(posArgs[0]);
          return null;
        }
        if (prop === 'extend') {
          obj.push(...toIterable(posArgs[0]));
          return null;
        }
        if (prop === 'pop') {
          return posArgs[0] !== undefined ? obj.splice(Number(posArgs[0]), 1)[0] : obj.pop();
        }
        if (prop === 'sort') {
          obj.sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))));
          return null;
        }
        if (prop === 'count') return obj.filter((x) => x === posArgs[0]).length;
        if (prop === 'index') return obj.indexOf(posArgs[0]);
      }

      if (obj instanceof PyDict) {
        if (prop === 'keys') return obj.keys();
        if (prop === 'values') return obj.values();
        if (prop === 'items') return obj.items();
        if (prop === 'get') return obj.has(posArgs[0]) ? obj.get(posArgs[0]) : posArgs[1] ?? null;
      }

      if (obj && typeof obj === 'object' && prop in (obj as Record<string, unknown>)) {
        const fn = (obj as Record<string, unknown>)[prop];
        if (typeof fn === 'function') {
          return (fn as (...a: unknown[]) => unknown)(...posArgs);
        }
      }

      throw new PyRuntimeError('AttributeError', `object has no attribute '${prop}'`);
    };

    const getAttr = (obj: unknown, prop: string): unknown => {
      if (obj instanceof PdDataFrame) {
        if (prop === 'shape') return obj.shape;
        if (prop === 'columns') return [...obj.columns];
        if (prop === 'dtypes') return obj.dtypes;
        if (prop === 'loc') return { __locTarget: obj };
        if (prop === 'iloc') return { __ilocTarget: obj };
        if (obj.columns.includes(prop)) return obj.col(prop);
      }
      if (obj instanceof PdSeries) {
        if (prop === 'is_unique') return obj.is_unique;
        if (prop === 'shape') return new PyTuple([obj.data.length]);
      }
      if (obj instanceof NpArray) {
        if (prop === 'shape') return obj.shape;
      }
      if (obj && typeof obj === 'object' && prop in (obj as Record<string, unknown>)) {
        return (obj as Record<string, unknown>)[prop];
      }
      throw new PyRuntimeError('AttributeError', `object has no attribute '${prop}'`);
    };

    const evalBinary = (op: string, l: unknown, r: unknown): unknown => {
      // Vectorized operations for PdSeries / NpArray
      if (l instanceof PdSeries || r instanceof PdSeries || l instanceof NpArray || r instanceof NpArray) {
        const isSeries = l instanceof PdSeries || r instanceof PdSeries;
        const lData =
          l instanceof PdSeries || l instanceof NpArray ? l.data : null;
        const rData =
          r instanceof PdSeries || r instanceof NpArray ? r.data : null;
        const len = lData ? lData.length : rData!.length;
        const out = Array.from({ length: len }, (_, idx) => {
          const lv = lData ? lData[idx] : l;
          const rv = rData ? rData[idx] : r;
          if (op === '&' || op === 'and') return Boolean(lv) && Boolean(rv);
          if (op === '|' || op === 'or') return Boolean(lv) || Boolean(rv);
          return evalBinary(op, lv, rv);
        });
        return isSeries ? new PdSeries(out) : new NpArray(out);
      }

      if (op === '+') {
        if (Array.isArray(l) && Array.isArray(r)) return [...l, ...r];
        if (typeof l === 'string' || typeof r === 'string') return String(l) + String(r);
        return Number(l) + Number(r);
      }
      if (op === '-') return Number(l) - Number(r);
      if (op === '*') {
        if (typeof l === 'string' && typeof r === 'number') return l.repeat(Math.max(0, r));
        if (Array.isArray(l) && typeof r === 'number') {
          return Array.from({ length: Math.max(0, r) }, () => l).flat();
        }
        return Number(l) * Number(r);
      }
      if (op === '/') {
        if (Number(r) === 0) throw new PyRuntimeError('ZeroDivisionError', 'division by zero');
        return Number(l) / Number(r);
      }
      if (op === '//') {
        if (Number(r) === 0) throw new PyRuntimeError('ZeroDivisionError', 'integer division or modulo by zero');
        return Math.floor(Number(l) / Number(r));
      }
      if (op === '%') {
        if (Number(r) === 0) throw new PyRuntimeError('ZeroDivisionError', 'modulo by zero');
        return Number(l) % Number(r);
      }
      if (op === '**') return Math.pow(Number(l), Number(r));
      if (op === '==') return l === r;
      if (op === '!=') return l !== r;
      if (op === '<') return (l as number) < (r as number);
      if (op === '<=') return (l as number) <= (r as number);
      if (op === '>') return (l as number) > (r as number);
      if (op === '>=') return (l as number) >= (r as number);
      if (op === 'is') return l === r;
      if (op === 'is not') return l !== r;
      if (op === 'in') {
        if (typeof r === 'string') return r.includes(String(l));
        if (r instanceof PySet) return r.has(l);
        if (r instanceof PyDict) return r.has(l);
        return toIterable(r).includes(l);
      }
      if (op === 'not in') return !evalBinary('in', l, r);
      throw new PyRuntimeError('TypeError', `unsupported operand type(s) for '${op}'`);
    };

    const evalExpr = (expr: Expr, env: Env): unknown => {
      switch (expr.kind) {
        case 'lit':
          return expr.value;
        case 'fstring': {
          return expr.raw.replace(/\{([^}]+)\}/g, (_m, inner: string) => {
            const colonIdx = inner.lastIndexOf(':');
            let codePart = inner;
            let spec = '';
            if (colonIdx > 0) {
              // Ensure colon isn't inside string or slice
              const candidateSpec = inner.slice(colonIdx + 1).trim();
              if (/^[,.0-9%fduxX<>^]+$/.test(candidateSpec)) {
                codePart = inner.slice(0, colonIdx);
                spec = candidateSpec;
              }
            }
            const subTokens = tokenizePython(codePart.trim());
            const subAst = new Parser(subTokens).parseProgram();
            if (subAst.length === 1 && subAst[0].kind === 'expr') {
              const val = evalExpr(subAst[0].expr, env);
              return formatWithSpec(val, spec);
            }
            return inner;
          });
        }
        case 'var':
          return lookupVar(expr.name, env);
        case 'list':
          return expr.items.map((it) => evalExpr(it, env));
        case 'tuple':
          return new PyTuple(expr.items.map((it) => evalExpr(it, env)));
        case 'dict':
          return new PyDict(expr.entries.map((e) => [evalExpr(e.key, env), evalExpr(e.value, env)]));
        case 'listcomp': {
          const iterVal = toIterable(evalExpr(expr.iter, env));
          const res: unknown[] = [];
          const localEnv = new Map(env);
          for (const item of iterVal) {
            tick();
            localEnv.set(expr.target, item);
            if (!expr.cond || Boolean(evalExpr(expr.cond, localEnv))) {
              res.push(evalExpr(expr.expr, localEnv));
            }
          }
          return res;
        }
        case 'unary': {
          const v = evalExpr(expr.arg, env);
          if (expr.op === '-') return -Number(v);
          if (expr.op === '+') return +Number(v);
          if (expr.op === 'not') return !Boolean(v);
          if (expr.op === '~') {
            if (v instanceof PdSeries || v instanceof NpArray) {
              return new PdSeries(v.data.map((x) => !Boolean(x)));
            }
            return ~Number(v);
          }
          return v;
        }
        case 'binary': {
          if (expr.op === 'and') {
            const lv = evalExpr(expr.left, env);
            return Boolean(lv) ? evalExpr(expr.right, env) : lv;
          }
          if (expr.op === 'or') {
            const lv = evalExpr(expr.left, env);
            return Boolean(lv) ? lv : evalExpr(expr.right, env);
          }
          return evalBinary(expr.op, evalExpr(expr.left, env), evalExpr(expr.right, env));
        }
        case 'ternary':
          return Boolean(evalExpr(expr.test, env))
            ? evalExpr(expr.cons, env)
            : evalExpr(expr.alt, env);
        case 'attr':
          return getAttr(evalExpr(expr.obj, env), expr.prop);
        case 'slice':
          return new PySlice(
            expr.start ? Number(evalExpr(expr.start, env)) : null,
            expr.stop ? Number(evalExpr(expr.stop, env)) : null,
            expr.step ? Number(evalExpr(expr.step, env)) : null
          );
        case 'index': {
          const target = evalExpr(expr.obj, env);
          const key = evalExpr(expr.key, env);

          // .loc[row_filter, col_list]
          if (target && typeof target === 'object' && '__locTarget' in target) {
            const dfTarget = (target as { __locTarget: PdDataFrame }).__locTarget;
            if (key instanceof PyTuple && key.items.length === 2) {
              const [rowSel, colSel] = key.items;
              const filtered =
                rowSel instanceof PdSeries || rowSel instanceof NpArray
                  ? dfTarget.filterMask(rowSel.data.map(Boolean))
                  : dfTarget;
              if (Array.isArray(colSel)) return filtered.selectColumns(colSel.map(String));
              if (typeof colSel === 'string') return filtered.col(colSel);
              return filtered;
            }
            if (key instanceof PdSeries || key instanceof NpArray) {
              return dfTarget.filterMask(key.data.map(Boolean));
            }
            return dfTarget;
          }

          // .iloc[idx_or_slice]
          if (target && typeof target === 'object' && '__ilocTarget' in target) {
            const dfTarget = (target as { __ilocTarget: PdDataFrame }).__ilocTarget;
            if (key instanceof PySlice) {
              const s = key.start ?? 0;
              const e = key.stop ?? dfTarget.rows.length;
              return new PdDataFrame(dfTarget.rows.slice(s, e), dfTarget.columns);
            }
            if (typeof key === 'number') {
              const idx = key < 0 ? dfTarget.rows.length + key : key;
              const r = dfTarget.rows[idx];
              if (!r) throw new PyRuntimeError('IndexError', 'single positional indexer is out-of-bounds');
              return new PdSeries(dfTarget.columns.map((c) => r[c]), String(idx), dfTarget.columns);
            }
          }

          if (target instanceof PdDataFrame) {
            if (typeof key === 'string') return target.col(key);
            if (Array.isArray(key)) return target.selectColumns(key.map(String));
            if (key instanceof PdSeries || key instanceof NpArray) {
              return target.filterMask(key.data.map(Boolean));
            }
            throw new PyRuntimeError('KeyError', String(key));
          }

          if (target instanceof PdGroupBy) {
            return target.select(String(key));
          }

          if (target instanceof PyDict) {
            if (!target.has(key)) throw new PyRuntimeError('KeyError', pyRepr(key));
            return target.get(key);
          }

          if (Array.isArray(target) || target instanceof PyTuple || typeof target === 'string') {
            const seq = target instanceof PyTuple ? target.items : target;
            if (key instanceof PySlice) {
              const len = seq.length;
              const s = key.start === null ? 0 : key.start < 0 ? Math.max(0, len + key.start) : key.start;
              const e = key.stop === null ? len : key.stop < 0 ? Math.max(0, len + key.stop) : key.stop;
              return typeof seq === 'string' ? seq.slice(s, e) : seq.slice(s, e);
            }
            const idx = Number(key) < 0 ? seq.length + Number(key) : Number(key);
            if (idx < 0 || idx >= seq.length) {
              throw new PyRuntimeError('IndexError', 'index out of range');
            }
            return seq[idx];
          }

          if (target instanceof PdSeries || target instanceof NpArray) {
            const idx = Number(key) < 0 ? target.data.length + Number(key) : Number(key);
            return target.data[idx];
          }

          throw new PyRuntimeError('TypeError', `'${typeof target}' object is not subscriptable`);
        }
        case 'lambda': {
          return (...callArgs: unknown[]) => {
            const localEnv = new Map(env);
            expr.params.forEach((p, idx) => localEnv.set(p, callArgs[idx]));
            return evalExpr(expr.body, localEnv);
          };
        }
        case 'call': {
          const posArgs: unknown[] = [];
          const kwArgs: Record<string, unknown> = {};
          for (const a of expr.args) {
            const val = evalExpr(a.expr, env);
            if (a.name) kwArgs[a.name] = val;
            else posArgs.push(val);
          }
          if (expr.fn.kind === 'attr') {
            const obj = evalExpr(expr.fn.obj, env);
            return callMethod(obj, expr.fn.prop, posArgs, kwArgs);
          }
          const fnVal = evalExpr(expr.fn, env);
          if (typeof fnVal === 'function') {
            const kwList = Object.entries(kwArgs).map(([name, val]) => new KwArg(name, val));
            return (fnVal as (...a: unknown[]) => unknown)(...posArgs, ...kwList);
          }
          throw new PyRuntimeError('TypeError', 'object is not callable');
        }
      }
    };

    const assignTarget = (target: Expr, op: string, rhsVal: unknown, env: Env): void => {
      if (target.kind === 'var') {
        if (op === '=') {
          env.set(target.name, rhsVal);
        } else {
          const prev = lookupVar(target.name, env);
          const binOp = op[0];
          env.set(target.name, evalBinary(binOp, prev, rhsVal));
        }
        return;
      }
      if (target.kind === 'tuple' && op === '=') {
        const vals = toIterable(rhsVal);
        if (vals.length !== target.items.length) {
          throw new PyRuntimeError('ValueError', `cannot unpack ${vals.length} values into ${target.items.length}`);
        }
        target.items.forEach((t, idx) => assignTarget(t, '=', vals[idx], env));
        return;
      }
      if (target.kind === 'index') {
        const obj = evalExpr(target.obj, env);
        const key = evalExpr(target.key, env);
        if (obj instanceof PdDataFrame) {
          obj.setColumn(String(key), rhsVal);
          return;
        }
        if (obj instanceof PyDict) {
          obj.set(key, rhsVal);
          return;
        }
        if (Array.isArray(obj)) {
          obj[Number(key)] = rhsVal;
          return;
        }
      }
      throw new PyRuntimeError('SyntaxError', 'cannot assign to target');
    };

    const recordOutput = (val: unknown) => {
      if (val instanceof PdDataFrame) {
        lastTable = val.toTable();
      } else if (val instanceof PdSeries) {
        lastTable = val.toTable();
      }
    };

    const execBlock = (block: Stmt[], env: Env, isTopLevel = false): unknown => {
      for (const stmt of block) {
        tick(stmt.line);
        switch (stmt.kind) {
          case 'pass':
          case 'import':
            break;
          case 'expr': {
            const val = evalExpr(stmt.expr, env);
            recordOutput(val);
            if (isTopLevel && val !== null && val !== undefined && !(val instanceof PdDataFrame) && !(val instanceof PdSeries)) {
              // Display standalone expression results in top-level Jupyter cell
              const isPrintCall =
                stmt.expr.kind === 'call' &&
                stmt.expr.fn.kind === 'var' &&
                stmt.expr.fn.name === 'print';
              if (!isPrintCall && stmt.expr.kind !== 'attr') {
                logs.push(pyRepr(val));
              } else if (stmt.expr.kind === 'attr') {
                logs.push(pyRepr(val));
              }
            }
            break;
          }
          case 'assign': {
            const val = evalExpr(stmt.value, env);
            assignTarget(stmt.target, stmt.op, val, env);
            break;
          }
          case 'assert': {
            const ok = Boolean(evalExpr(stmt.test, env));
            if (!ok) {
              const msg = stmt.msg ? pyRepr(evalExpr(stmt.msg, env)) : `Assertion failed at line ${stmt.line}`;
              throw new PyRuntimeError('AssertionError', msg, stmt.line);
            }
            logs.push(`PASS (line ${stmt.line}): assertion verified`);
            break;
          }
          case 'if': {
            let matched = false;
            for (const br of stmt.branches) {
              if (Boolean(evalExpr(br.test, env))) {
                execBlock(br.body, env, false);
                matched = true;
                break;
              }
            }
            if (!matched && stmt.elseBody) {
              execBlock(stmt.elseBody, env, false);
            }
            break;
          }
          case 'for': {
            const items = toIterable(evalExpr(stmt.iter, env));
            for (const item of items) {
              tick(stmt.line);
              if (stmt.targets.length === 1) {
                env.set(stmt.targets[0], item);
              } else {
                const unpacked = toIterable(item);
                stmt.targets.forEach((t, idx) => env.set(t, unpacked[idx]));
              }
              try {
                execBlock(stmt.body, env, false);
              } catch (sig) {
                if (sig instanceof BreakSignal) break;
                if (sig instanceof ContinueSignal) continue;
                throw sig;
              }
            }
            break;
          }
          case 'while': {
            while (Boolean(evalExpr(stmt.test, env))) {
              tick(stmt.line);
              try {
                execBlock(stmt.body, env, false);
              } catch (sig) {
                if (sig instanceof BreakSignal) break;
                if (sig instanceof ContinueSignal) continue;
                throw sig;
              }
            }
            break;
          }
          case 'def': {
            const capturedEnv = env;
            const fn = (...args: unknown[]) => {
              const fnEnv = new Map(capturedEnv);
              stmt.params.forEach((p, idx) => fnEnv.set(p, args[idx]));
              try {
                execBlock(stmt.body, fnEnv, false);
                return null;
              } catch (sig) {
                if (sig instanceof ReturnSignal) return sig.value;
                throw sig;
              }
            };
            env.set(stmt.name, fn);
            break;
          }
          case 'return':
            throw new ReturnSignal(stmt.value ? evalExpr(stmt.value, env) : null);
          case 'break':
            throw new BreakSignal();
          case 'continue':
            throw new ContinueSignal();
        }
      }
      return null;
    };

    if (stmts.length === 0) {
      return {
        status: 'error',
        logs: ['SyntaxError: Code cell is empty. Enter Python statements and click Run Cell.'],
        executionMs: 0,
      };
    }

    execBlock(stmts, globalEnv, true);

    if (logs.length === 0 && !lastTable) {
      logs.push('Cell executed successfully (0 errors). Use print(...) or evaluate an expression on the last line to view output.');
    }

    const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    return {
      status: 'ok',
      logs,
      tableHeaders: lastTable?.headers,
      tableRows: lastTable?.rows,
      executionMs: Math.max(1, Math.round(endMs - startMs)),
    };
  } catch (err) {
    const endMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const message =
      err instanceof PyRuntimeError
        ? `${err.pyType}${err.line ? ` (line ${err.line})` : ''}: ${err.message}`
        : err instanceof Error
        ? err.message
        : String(err);
    return {
      status: 'error',
      logs: [...logs, message],
      tableHeaders: lastTable?.headers,
      tableRows: lastTable?.rows,
      executionMs: Math.max(1, Math.round(endMs - startMs)),
    };
  }
}
