// Lightweight client-side Excel formula evaluator for interactive learning sandboxes.
// Supports VLOOKUP, XLOOKUP, INDEX, MATCH, IFERROR, IF, IFS, AND, OR,
// SUM, SUMIF, SUMIFS, COUNT, COUNTA, COUNTIF, COUNTIFS, AVERAGE, AVERAGEIF, AVERAGEIFS,
// MEDIAN, MIN, MAX, ROUND, TRIM, PROPER, UPPER, LOWER, LEFT, RIGHT, MID, LEN, CONCAT, TEXT, VALUE, YEAR, MONTH, DAY.

export type CellScalar = string | number | boolean | null;

export interface SheetData {
  name: string;
  columns: string[]; // e.g., ['A', 'B', 'C', 'D', 'E', 'F']
  rowCount: number;
  cells: Record<string, string>; // key like "A1" -> raw input (either literal or "=FORMULA...")
}

export interface WorkbookData {
  sheets: Record<string, SheetData>;
  activeSheet: string;
}

export interface FormulaEvalResult {
  value: CellScalar;
  display: string;
  isError: boolean;
  trace?: string;
}

const EXCEL_ERRORS = new Set([
  '#N/A',
  '#VALUE!',
  '#REF!',
  '#DIV/0!',
  '#NAME?',
  '#NUM!',
  '#ERROR!',
]);

export function isExcelError(val: CellScalar): boolean {
  return typeof val === 'string' && EXCEL_ERRORS.has(val);
}

export function colLetterToIndex(col: string): number {
  let idx = 0;
  const upper = col.toUpperCase();
  for (let i = 0; i < upper.length; i++) {
    idx = idx * 26 + (upper.charCodeAt(i) - 64);
  }
  return idx - 1;
}

export function indexToColLetter(idx: number): string {
  let res = '';
  let n = idx + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    res = String.fromCharCode(65 + rem) + res;
    n = Math.floor((n - 1) / 26);
  }
  return res;
}

export function parseCellAddress(ref: string): { sheet?: string; col: string; row: number } | null {
  const cleaned = ref.trim();
  const bangIdx = cleaned.indexOf('!');
  let sheet: string | undefined;
  let cellPart = cleaned;

  if (bangIdx !== -1) {
    sheet = cleaned.slice(0, bangIdx).trim().replace(/^'|'$/g, '');
    cellPart = cleaned.slice(bangIdx + 1).trim();
  }

  const m = cellPart.match(/^\$?([A-Za-z]{1,3})\$?(\d+)$/);
  if (!m) return null;
  return {
    sheet,
    col: m[1].toUpperCase(),
    row: parseInt(m[2], 10),
  };
}

export function parseRangeAddress(
  ref: string,
  defaultSheet: string
): { sheet: string; startCol: number; startRow: number; endCol: number; endRow: number } | null {
  const cleaned = ref.trim();
  const bangIdx = cleaned.indexOf('!');
  let sheet = defaultSheet;
  let rangePart = cleaned;

  if (bangIdx !== -1) {
    sheet = cleaned.slice(0, bangIdx).trim().replace(/^'|'$/g, '');
    rangePart = cleaned.slice(bangIdx + 1).trim();
  }

  const parts = rangePart.split(':');
  if (parts.length !== 2) return null;

  const start = parseCellAddress(parts[0]);
  const end = parseCellAddress(parts[1]);
  if (!start || !end) return null;

  const c1 = colLetterToIndex(start.col);
  const c2 = colLetterToIndex(end.col);
  const r1 = start.row;
  const r2 = end.row;

  return {
    sheet,
    startCol: Math.min(c1, c2),
    endCol: Math.max(c1, c2),
    startRow: Math.min(r1, r2),
    endRow: Math.max(r1, r2),
  };
}

function parseRawScalar(raw: string | undefined): CellScalar {
  if (raw === undefined || raw === '') return '';
  const trimmed = raw.trim();
  if (trimmed.toUpperCase() === 'TRUE') return true;
  if (trimmed.toUpperCase() === 'FALSE') return false;
  if (/^-?\d+(\.\d+)?$/.test(trimmed)) {
    return Number(trimmed);
  }
  return raw;
}

function toNumber(val: CellScalar): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val === 'boolean') return val ? 1 : 0;
  if (typeof val === 'string') {
    const s = val.trim().replace(/[$,%]/g, '');
    if (s === '') return null;
    const n = Number(s);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function toDisplayString(val: CellScalar): string {
  if (val === null || val === undefined) return '';
  if (typeof val === 'boolean') return val ? 'TRUE' : 'FALSE';
  if (typeof val === 'number') {
    if (Number.isInteger(val)) return String(val);
    return String(Number(val.toFixed(4)));
  }
  return String(val);
}

function normalizeText(val: CellScalar): string {
  return toDisplayString(val).trim().toLowerCase();
}

function valuesEqual(a: CellScalar, b: CellScalar): boolean {
  if (isExcelError(a) || isExcelError(b)) return a === b;
  const na = toNumber(a);
  const nb = toNumber(b);
  if (na !== null && nb !== null) {
    return Math.abs(na - nb) < 1e-9;
  }
  return normalizeText(a) === normalizeText(b);
}

function matchesCriteria(cellVal: CellScalar, criteria: CellScalar): boolean {
  if (typeof criteria === 'string') {
    const crit = criteria.trim();
    const opMatch = crit.match(/^(<>|!=|>=|<=|>|<|=)(.*)$/);
    if (opMatch) {
      const op = opMatch[1];
      const rhsRaw = opMatch[2].trim();
      const rhsScalar = parseRawScalar(rhsRaw);
      const lhsNum = toNumber(cellVal);
      const rhsNum = toNumber(rhsScalar);

      if (op === '=' || op === '<>' || op === '!=') {
        const eq = valuesEqual(cellVal, rhsScalar);
        return op === '=' ? eq : !eq;
      }
      if (lhsNum !== null && rhsNum !== null) {
        if (op === '>') return lhsNum > rhsNum;
        if (op === '>=') return lhsNum >= rhsNum;
        if (op === '<') return lhsNum < rhsNum;
        if (op === '<=') return lhsNum <= rhsNum;
      }
      const ls = normalizeText(cellVal);
      const rs = normalizeText(rhsScalar);
      if (op === '>') return ls > rs;
      if (op === '>=') return ls >= rs;
      if (op === '<') return ls < rs;
      if (op === '<=') return ls <= rs;
    }
    if (crit.includes('*') || crit.includes('?')) {
      const escaped = crit
        .replace(/[.+^${}()|[\]\\]/g, '\\$&')
        .replace(/\*/g, '.*')
        .replace(/\?/g, '.');
      const regex = new RegExp(`^${escaped}$`, 'i');
      return regex.test(toDisplayString(cellVal));
    }
  }
  return valuesEqual(cellVal, criteria);
}

// Tokenizer for Excel expressions
type TokenType = 'number' | 'string' | 'bool' | 'ident' | 'ref' | 'op' | 'lparen' | 'rparen' | 'comma';

interface Token {
  type: TokenType;
  value: string;
}

function tokenizeFormula(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = expr.length;

  while (i < len) {
    const ch = expr[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Quoted string "..."
    if (ch === '"') {
      let s = '';
      i++;
      while (i < len) {
        if (expr[i] === '"' && expr[i + 1] === '"') {
          s += '"';
          i += 2;
        } else if (expr[i] === '"') {
          i++;
          break;
        } else {
          s += expr[i++];
        }
      }
      tokens.push({ type: 'string', value: s });
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen', value: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen', value: ')' });
      i++;
      continue;
    }
    if (ch === ',') {
      tokens.push({ type: 'comma', value: ',' });
      i++;
      continue;
    }

    // Multi-char comparison operators
    const two = expr.slice(i, i + 2);
    if (two === '<>' || two === '!=' || two === '>=' || two === '<=') {
      tokens.push({ type: 'op', value: two });
      i += 2;
      continue;
    }

    if ('+-*/^&=<>'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    // Number literal
    if (/\d/.test(ch) || (ch === '.' && /\d/.test(expr[i + 1] || ''))) {
      let numStr = '';
      while (i < len && /[\d.]/.test(expr[i])) {
        numStr += expr[i++];
      }
      tokens.push({ type: 'number', value: numStr });
      continue;
    }

    // Quoted sheet ref like 'Sheet 1'!A2:D6
    if (ch === "'") {
      let refStr = "'";
      i++;
      while (i < len && expr[i] !== "'") {
        refStr += expr[i++];
      }
      if (i < len) refStr += expr[i++]; // closing '
      while (i < len && /[A-Za-z0-9!$:]/.test(expr[i])) {
        refStr += expr[i++];
      }
      tokens.push({ type: 'ref', value: refStr });
      continue;
    }

    // Identifiers, functions, cell references, range references (A2, $A$2, Products!$A$2:$D$6, Products[Unit_Cost], TRUE, FALSE)
    if (/[A-Za-z_$]/.test(ch)) {
      let ident = '';
      while (i < len && /[A-Za-z0-9_$.!:[\]]/.test(expr[i])) {
        ident += expr[i++];
      }
      const upper = ident.toUpperCase();
      if (upper === 'TRUE' || upper === 'FALSE') {
        tokens.push({ type: 'bool', value: upper });
      } else if (
        ident.includes('!') ||
        ident.includes(':') ||
        /^[A-Za-z0-9_]+\[[^\]]+\]$/.test(ident) ||
        /^\$?[A-Za-z]{1,3}\$?\d+$/.test(ident)
      ) {
        tokens.push({ type: 'ref', value: ident });
      } else {
        tokens.push({ type: 'ident', value: ident });
      }
      continue;
    }

    // Fallback skip
    i++;
  }

  return tokens;
}

type EvalNodeValue =
  | { kind: 'scalar'; val: CellScalar }
  | { kind: 'matrix'; rows: CellScalar[][]; sheet: string; startCol: number; startRow: number };

function asScalar(v: EvalNodeValue): CellScalar {
  if (v.kind === 'scalar') return v.val;
  return v.rows[0]?.[0] ?? '';
}

function asMatrix(v: EvalNodeValue): CellScalar[][] {
  if (v.kind === 'matrix') return v.rows;
  return [[v.val]];
}

function flattenScalars(args: EvalNodeValue[]): CellScalar[] {
  const out: CellScalar[] = [];
  for (const a of args) {
    if (a.kind === 'scalar') {
      out.push(a.val);
    } else {
      for (const r of a.rows) {
        for (const c of r) {
          out.push(c);
        }
      }
    }
  }
  return out;
}

export function evaluateWorkbook(workbook: WorkbookData): {
  computed: Record<string, Record<string, FormulaEvalResult>>;
} {
  const computed: Record<string, Record<string, FormulaEvalResult>> = {};
  const visiting = new Set<string>();

  for (const sheetName of Object.keys(workbook.sheets)) {
    computed[sheetName] = {};
  }

  const getCellValue = (sheetName: string, address: string): CellScalar => {
    const sheet = workbook.sheets[sheetName];
    if (!sheet) return '#REF!';
    const key = address.toUpperCase();
    if (computed[sheetName]?.[key]) {
      return computed[sheetName][key].value;
    }
    const visitKey = `${sheetName}!${key}`;
    if (visiting.has(visitKey)) {
      return '#ERROR!';
    }
    const raw = sheet.cells[key];
    if (raw === undefined || raw === '') return '';

    if (raw.trim().startsWith('=')) {
      visiting.add(visitKey);
      const res = evaluateFormulaString(raw, sheetName, workbook, getCellValue);
      visiting.delete(visitKey);
      computed[sheetName][key] = res;
      return res.value;
    }

    const scalar = parseRawScalar(raw);
    computed[sheetName][key] = {
      value: scalar,
      display: toDisplayString(scalar),
      isError: isExcelError(scalar),
    };
    return scalar;
  };

  for (const [sheetName, sheet] of Object.entries(workbook.sheets)) {
    for (const addr of Object.keys(sheet.cells)) {
      const upper = addr.toUpperCase();
      if (!computed[sheetName][upper]) {
        const raw = sheet.cells[addr];
        if (raw && raw.trim().startsWith('=')) {
          const visitKey = `${sheetName}!${upper}`;
          visiting.add(visitKey);
          const res = evaluateFormulaString(raw, sheetName, workbook, getCellValue);
          visiting.delete(visitKey);
          computed[sheetName][upper] = res;
        } else {
          const scalar = parseRawScalar(raw);
          computed[sheetName][upper] = {
            value: scalar,
            display: toDisplayString(scalar),
            isError: isExcelError(scalar),
          };
        }
      }
    }
  }

  return { computed };
}

export function evaluateSingleFormula(
  formula: string,
  sheetName: string,
  workbook: WorkbookData
): FormulaEvalResult {
  const { computed } = evaluateWorkbook(workbook);
  const getCellValue = (targetSheet: string, address: string): CellScalar => {
    const key = address.toUpperCase();
    if (computed[targetSheet]?.[key]) {
      return computed[targetSheet][key].value;
    }
    const raw = workbook.sheets[targetSheet]?.cells[key];
    return parseRawScalar(raw);
  };
  return evaluateFormulaString(formula, sheetName, workbook, getCellValue);
}

function evaluateFormulaString(
  rawFormula: string,
  currentSheet: string,
  workbook: WorkbookData,
  getCellValue: (sheet: string, addr: string) => CellScalar
): FormulaEvalResult {
  const trimmed = rawFormula.trim();
  if (!trimmed.startsWith('=')) {
    const scalar = parseRawScalar(trimmed);
    return {
      value: scalar,
      display: toDisplayString(scalar),
      isError: isExcelError(scalar),
    };
  }

  const expr = trimmed.slice(1).trim();
  const tokens = tokenizeFormula(expr);
  let pos = 0;
  const traces: string[] = [];

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  const resolveSheetName = (requested?: string): string | null => {
    if (!requested) return currentSheet;
    const found = Object.keys(workbook.sheets).find(
      (s) => s.toLowerCase() === requested.toLowerCase()
    );
    return found || null;
  };

  const evalRef = (refToken: string): EvalNodeValue => {
    const structMatch = refToken.match(/^([A-Za-z0-9_]+)\[([^\]]+)\]$/);
    if (structMatch) {
      const targetSheet = resolveSheetName(structMatch[1]);
      if (!targetSheet) return { kind: 'scalar', val: '#REF!' };
      const sheetObj = workbook.sheets[targetSheet];
      const targetColName = structMatch[2].trim().toLowerCase();
      const colLetter = sheetObj.columns.find((col) => {
        const headerVal = String(sheetObj.cells[`${col}1`] || '')
          .trim()
          .toLowerCase();
        return headerVal === targetColName;
      });
      if (!colLetter) return { kind: 'scalar', val: '#REF!' };
      const rows: CellScalar[][] = [];
      for (let r = 2; r <= sheetObj.rowCount; r++) {
        rows.push([getCellValue(targetSheet, `${colLetter}${r}`)]);
      }
      return {
        kind: 'matrix',
        rows,
        sheet: targetSheet,
        startCol: colLetterToIndex(colLetter),
        startRow: 2,
      };
    }

    if (refToken.includes(':')) {
      const parsed = parseRangeAddress(refToken, currentSheet);
      if (!parsed) return { kind: 'scalar', val: '#REF!' };
      const targetSheet = resolveSheetName(parsed.sheet);
      if (!targetSheet) return { kind: 'scalar', val: '#REF!' };
      const rows: CellScalar[][] = [];
      for (let r = parsed.startRow; r <= parsed.endRow; r++) {
        const rowArr: CellScalar[] = [];
        for (let c = parsed.startCol; c <= parsed.endCol; c++) {
          const addr = `${indexToColLetter(c)}${r}`;
          rowArr.push(getCellValue(targetSheet, addr));
        }
        rows.push(rowArr);
      }
      return {
        kind: 'matrix',
        rows,
        sheet: targetSheet,
        startCol: parsed.startCol,
        startRow: parsed.startRow,
      };
    }

    const parsed = parseCellAddress(refToken);
    if (!parsed) return { kind: 'scalar', val: '#NAME?' };
    const targetSheet = resolveSheetName(parsed.sheet);
    if (!targetSheet) return { kind: 'scalar', val: '#REF!' };
    const val = getCellValue(targetSheet, `${parsed.col}${parsed.row}`);
    return { kind: 'scalar', val };
  };

  const callFunction = (name: string, args: EvalNodeValue[]): EvalNodeValue => {
    const fn = name.toUpperCase();

    const firstArgError = (checkAll = true): CellScalar | null => {
      if (fn === 'IFERROR' || fn === 'ISERROR' || fn === 'ISNA') return null;
      const list = checkAll ? flattenScalars(args) : [asScalar(args[0])];
      for (const item of list) {
        if (isExcelError(item)) return item;
      }
      return null;
    };

    switch (fn) {
      case 'IFERROR': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const primary = asScalar(args[0]);
        if (isExcelError(primary)) {
          const fallback = asScalar(args[1]);
          traces.push(`IFERROR caught ${String(primary)} and returned "${toDisplayString(fallback)}"`);
          return { kind: 'scalar', val: fallback };
        }
        return { kind: 'scalar', val: primary };
      }

      case 'ISERROR': {
        const v = args[0] ? asScalar(args[0]) : '';
        return { kind: 'scalar', val: isExcelError(v) };
      }

      case 'ISNA': {
        const v = args[0] ? asScalar(args[0]) : '';
        return { kind: 'scalar', val: v === '#N/A' };
      }

      case 'ISBLANK': {
        const v = args[0] ? asScalar(args[0]) : '';
        return { kind: 'scalar', val: v === '' || v === null };
      }

      case 'IF': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const cond = asScalar(args[0]);
        if (isExcelError(cond)) return { kind: 'scalar', val: cond };
        const truthy = Boolean(
          typeof cond === 'number' ? cond !== 0 : typeof cond === 'boolean' ? cond : normalizeText(cond) === 'true'
        );
        const chosen = truthy ? asScalar(args[1]) : args[2] ? asScalar(args[2]) : false;
        traces.push(`IF condition evaluated to ${truthy ? 'TRUE' : 'FALSE'} -> "${toDisplayString(chosen)}"`);
        return { kind: 'scalar', val: chosen };
      }

      case 'IFS': {
        for (let i = 0; i + 1 < args.length; i += 2) {
          const cond = asScalar(args[i]);
          if (isExcelError(cond)) return { kind: 'scalar', val: cond };
          const truthy = Boolean(
            typeof cond === 'number' ? cond !== 0 : typeof cond === 'boolean' ? cond : normalizeText(cond) === 'true'
          );
          if (truthy) {
            const val = asScalar(args[i + 1]);
            traces.push(`IFS matched condition #${i / 2 + 1} -> "${toDisplayString(val)}"`);
            return { kind: 'scalar', val };
          }
        }
        return { kind: 'scalar', val: '#N/A' };
      }

      case 'AND': {
        const items = flattenScalars(args);
        for (const item of items) {
          if (isExcelError(item)) return { kind: 'scalar', val: item };
          if (!item || item === 0 || normalizeText(item) === 'false') {
            return { kind: 'scalar', val: false };
          }
        }
        return { kind: 'scalar', val: items.length > 0 };
      }

      case 'OR': {
        const items = flattenScalars(args);
        for (const item of items) {
          if (isExcelError(item)) return { kind: 'scalar', val: item };
          if (item && item !== 0 && normalizeText(item) !== 'false') {
            return { kind: 'scalar', val: true };
          }
        }
        return { kind: 'scalar', val: false };
      }

      case 'NOT': {
        const v = args[0] ? asScalar(args[0]) : false;
        if (isExcelError(v)) return { kind: 'scalar', val: v };
        return { kind: 'scalar', val: !v };
      }

      case 'VLOOKUP': {
        if (args.length < 3) return { kind: 'scalar', val: '#VALUE!' };
        const lookupVal = asScalar(args[0]);
        if (isExcelError(lookupVal)) return { kind: 'scalar', val: lookupVal };
        const tableNode = args[1];
        const table = asMatrix(tableNode);
        const colIdxNum = toNumber(asScalar(args[2]));
        if (colIdxNum === null || colIdxNum < 1) return { kind: 'scalar', val: '#VALUE!' };
        const colIdx = Math.floor(colIdxNum);
        const maxCols = table[0]?.length || 0;
        if (colIdx > maxCols) {
          traces.push(`VLOOKUP column index ${colIdx} exceeds table width (${maxCols} columns) -> #REF!`);
          return { kind: 'scalar', val: '#REF!' };
        }
        const rangeLookupArg = args[3] ? asScalar(args[3]) : true;
        const exactMatch =
          rangeLookupArg === false ||
          rangeLookupArg === 0 ||
          normalizeText(rangeLookupArg) === 'false';

        if (exactMatch) {
          for (let r = 0; r < table.length; r++) {
            const candidate = table[r][0];
            if (valuesEqual(candidate, lookupVal)) {
              const result = table[r][colIdx - 1] ?? '';
              const sheetPrefix = tableNode.kind === 'matrix' ? `${tableNode.sheet}!` : '';
              const rowNum = tableNode.kind === 'matrix' ? tableNode.startRow + r : r + 1;
              traces.push(
                `VLOOKUP searched "${toDisplayString(lookupVal)}" in column 1 of ${sheetPrefix}table -> matched row ${rowNum} -> returned column ${colIdx}: "${toDisplayString(result)}"`
              );
              return { kind: 'scalar', val: result };
            }
          }
          traces.push(
            `VLOOKUP searched "${toDisplayString(lookupVal)}" (exact match) in column 1 -> no match found -> #N/A`
          );
          return { kind: 'scalar', val: '#N/A' };
        } else {
          // Approximate match (ascending sorted)
          let bestRow = -1;
          for (let r = 0; r < table.length; r++) {
            const candNum = toNumber(table[r][0]);
            const lookNum = toNumber(lookupVal);
            if (candNum !== null && lookNum !== null) {
              if (candNum <= lookNum) bestRow = r;
            } else if (normalizeText(table[r][0]) <= normalizeText(lookupVal)) {
              bestRow = r;
            }
          }
          if (bestRow === -1) return { kind: 'scalar', val: '#N/A' };
          const result = table[bestRow][colIdx - 1] ?? '';
          traces.push(
            `VLOOKUP approximate match for "${toDisplayString(lookupVal)}" -> row ${bestRow + 1}, col ${colIdx}: "${toDisplayString(result)}"`
          );
          return { kind: 'scalar', val: result };
        }
      }

      case 'HLOOKUP': {
        if (args.length < 3) return { kind: 'scalar', val: '#VALUE!' };
        const lookupVal = asScalar(args[0]);
        if (isExcelError(lookupVal)) return { kind: 'scalar', val: lookupVal };
        const table = asMatrix(args[1]);
        const rowIdxNum = toNumber(asScalar(args[2]));
        if (rowIdxNum === null || rowIdxNum < 1) return { kind: 'scalar', val: '#VALUE!' };
        const rowIdx = Math.floor(rowIdxNum);
        if (rowIdx > table.length) return { kind: 'scalar', val: '#REF!' };
        const topRow = table[0] || [];
        const rangeLookupArg = args[3] ? asScalar(args[3]) : true;
        const exactMatch =
          rangeLookupArg === false ||
          rangeLookupArg === 0 ||
          normalizeText(rangeLookupArg) === 'false';

        if (exactMatch) {
          for (let c = 0; c < topRow.length; c++) {
            if (valuesEqual(topRow[c], lookupVal)) {
              const result = table[rowIdx - 1][c] ?? '';
              traces.push(
                `HLOOKUP matched "${toDisplayString(lookupVal)}" in top row col ${c + 1} -> row ${rowIdx}: "${toDisplayString(result)}"`
              );
              return { kind: 'scalar', val: result };
            }
          }
          return { kind: 'scalar', val: '#N/A' };
        }
        let bestCol = -1;
        for (let c = 0; c < topRow.length; c++) {
          const candNum = toNumber(topRow[c]);
          const lookNum = toNumber(lookupVal);
          if (candNum !== null && lookNum !== null) {
            if (candNum <= lookNum) bestCol = c;
          } else if (normalizeText(topRow[c]) <= normalizeText(lookupVal)) {
            bestCol = c;
          }
        }
        if (bestCol === -1) return { kind: 'scalar', val: '#N/A' };
        return { kind: 'scalar', val: table[rowIdx - 1][bestCol] ?? '' };
      }

      case 'XLOOKUP': {
        if (args.length < 3) return { kind: 'scalar', val: '#VALUE!' };
        const lookupVal = asScalar(args[0]);
        if (isExcelError(lookupVal)) return { kind: 'scalar', val: lookupVal };
        const lookupArr = flattenScalars([args[1]]);
        const returnArr = flattenScalars([args[2]]);
        const ifNotFound = args[3] ? asScalar(args[3]) : '#N/A';

        for (let i = 0; i < lookupArr.length; i++) {
          if (valuesEqual(lookupArr[i], lookupVal)) {
            const result = returnArr[i] ?? '';
            traces.push(
              `XLOOKUP matched "${toDisplayString(lookupVal)}" at position ${i + 1} -> returned "${toDisplayString(result)}"`
            );
            return { kind: 'scalar', val: result };
          }
        }
        traces.push(
          `XLOOKUP did not find "${toDisplayString(lookupVal)}" -> returned fallback "${toDisplayString(ifNotFound)}"`
        );
        return { kind: 'scalar', val: ifNotFound };
      }

      case 'MATCH': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const lookupVal = asScalar(args[0]);
        if (isExcelError(lookupVal)) return { kind: 'scalar', val: lookupVal };
        const arr = flattenScalars([args[1]]);
        const matchType = args[2] ? toNumber(asScalar(args[2])) ?? 1 : 1;

        if (matchType === 0) {
          for (let i = 0; i < arr.length; i++) {
            if (valuesEqual(arr[i], lookupVal)) {
              traces.push(`MATCH found "${toDisplayString(lookupVal)}" at index ${i + 1}`);
              return { kind: 'scalar', val: i + 1 };
            }
          }
          return { kind: 'scalar', val: '#N/A' };
        }
        // matchType 1 (largest <= lookupVal)
        let bestIdx = -1;
        for (let i = 0; i < arr.length; i++) {
          const aNum = toNumber(arr[i]);
          const lNum = toNumber(lookupVal);
          if (aNum !== null && lNum !== null && aNum <= lNum) bestIdx = i;
        }
        return bestIdx === -1 ? { kind: 'scalar', val: '#N/A' } : { kind: 'scalar', val: bestIdx + 1 };
      }

      case 'INDEX': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const matrix = asMatrix(args[0]);
        const rowNum = toNumber(asScalar(args[1]));
        if (rowNum === null || rowNum < 1) return { kind: 'scalar', val: '#VALUE!' };
        const colNum = args[2] ? toNumber(asScalar(args[2])) ?? 1 : 1;
        const rIdx = Math.floor(rowNum) - 1;
        const cIdx = Math.floor(colNum) - 1;
        if (rIdx >= matrix.length || cIdx < 0 || cIdx >= (matrix[0]?.length || 0)) {
          return { kind: 'scalar', val: '#REF!' };
        }
        const val = matrix[rIdx][cIdx] ?? '';
        traces.push(`INDEX retrieved row ${rIdx + 1}, col ${cIdx + 1} -> "${toDisplayString(val)}"`);
        return { kind: 'scalar', val };
      }

      case 'SUM': {
        const err = firstArgError();
        if (err) return { kind: 'scalar', val: err };
        const vals = flattenScalars(args);
        let sum = 0;
        for (const v of vals) {
          const n = toNumber(v);
          if (n !== null) sum += n;
        }
        return { kind: 'scalar', val: Number(sum.toFixed(6)) };
      }

      case 'SUBTOTAL': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const fnNum = Math.floor(toNumber(asScalar(args[0])) ?? 0);
        const vals = flattenScalars(args.slice(1));
        const nums = vals.map(toNumber).filter((n): n is number => n !== null);
        if (fnNum === 1 || fnNum === 101) {
          if (nums.length === 0) return { kind: 'scalar', val: '#DIV/0!' };
          return { kind: 'scalar', val: Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(4)) };
        }
        if (fnNum === 2 || fnNum === 102) return { kind: 'scalar', val: nums.length };
        if (fnNum === 3 || fnNum === 103) {
          return { kind: 'scalar', val: vals.filter((v) => v !== '' && v !== null).length };
        }
        if (fnNum === 4 || fnNum === 104) return { kind: 'scalar', val: nums.length ? Math.max(...nums) : 0 };
        if (fnNum === 5 || fnNum === 105) return { kind: 'scalar', val: nums.length ? Math.min(...nums) : 0 };
        if (fnNum === 9 || fnNum === 109) {
          const sum = nums.reduce((a, b) => a + b, 0);
          return { kind: 'scalar', val: Number(sum.toFixed(6)) };
        }
        return { kind: 'scalar', val: '#VALUE!' };
      }

      case 'AVERAGE': {
        const err = firstArgError();
        if (err) return { kind: 'scalar', val: err };
        const nums = flattenScalars(args).map(toNumber).filter((n): n is number => n !== null);
        if (nums.length === 0) return { kind: 'scalar', val: '#DIV/0!' };
        const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
        return { kind: 'scalar', val: Number(avg.toFixed(4)) };
      }

      case 'MEDIAN': {
        const err = firstArgError();
        if (err) return { kind: 'scalar', val: err };
        const nums = flattenScalars(args)
          .map(toNumber)
          .filter((n): n is number => n !== null)
          .sort((a, b) => a - b);
        if (nums.length === 0) return { kind: 'scalar', val: '#NUM!' };
        const mid = Math.floor(nums.length / 2);
        const med = nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
        return { kind: 'scalar', val: med };
      }

      case 'MIN': {
        const err = firstArgError();
        if (err) return { kind: 'scalar', val: err };
        const nums = flattenScalars(args).map(toNumber).filter((n): n is number => n !== null);
        return { kind: 'scalar', val: nums.length > 0 ? Math.min(...nums) : 0 };
      }

      case 'MAX': {
        const err = firstArgError();
        if (err) return { kind: 'scalar', val: err };
        const nums = flattenScalars(args).map(toNumber).filter((n): n is number => n !== null);
        return { kind: 'scalar', val: nums.length > 0 ? Math.max(...nums) : 0 };
      }

      case 'COUNT': {
        const nums = flattenScalars(args).map(toNumber).filter((n): n is number => n !== null);
        return { kind: 'scalar', val: nums.length };
      }

      case 'COUNTA': {
        const nonEmpty = flattenScalars(args).filter((v) => v !== '' && v !== null);
        return { kind: 'scalar', val: nonEmpty.length };
      }

      case 'SUMIF': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const critRange = flattenScalars([args[0]]);
        const criteria = asScalar(args[1]);
        const sumRange = args[2] ? flattenScalars([args[2]]) : critRange;
        let sum = 0;
        let matches = 0;
        for (let i = 0; i < critRange.length; i++) {
          if (matchesCriteria(critRange[i], criteria)) {
            matches++;
            const n = toNumber(sumRange[i] ?? 0);
            if (n !== null) sum += n;
          }
        }
        traces.push(`SUMIF matched ${matches} rows for "${toDisplayString(criteria)}" -> total ${sum}`);
        return { kind: 'scalar', val: Number(sum.toFixed(6)) };
      }

      case 'SUMIFS': {
        if (args.length < 3 || (args.length - 1) % 2 !== 0) return { kind: 'scalar', val: '#VALUE!' };
        const sumRange = flattenScalars([args[0]]);
        const pairs: { range: CellScalar[]; crit: CellScalar }[] = [];
        for (let i = 1; i < args.length; i += 2) {
          pairs.push({ range: flattenScalars([args[i]]), crit: asScalar(args[i + 1]) });
        }
        let sum = 0;
        let matches = 0;
        for (let i = 0; i < sumRange.length; i++) {
          if (pairs.every((p) => matchesCriteria(p.range[i] ?? '', p.crit))) {
            matches++;
            const n = toNumber(sumRange[i] ?? 0);
            if (n !== null) sum += n;
          }
        }
        traces.push(`SUMIFS matched ${matches} rows across ${pairs.length} criteria -> total ${sum}`);
        return { kind: 'scalar', val: Number(sum.toFixed(6)) };
      }

      case 'COUNTIF': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const range = flattenScalars([args[0]]);
        const crit = asScalar(args[1]);
        const count = range.filter((v) => matchesCriteria(v, crit)).length;
        traces.push(`COUNTIF matched ${count} rows for "${toDisplayString(crit)}"`);
        return { kind: 'scalar', val: count };
      }

      case 'COUNTIFS': {
        if (args.length < 2 || args.length % 2 !== 0) return { kind: 'scalar', val: '#VALUE!' };
        const pairs: { range: CellScalar[]; crit: CellScalar }[] = [];
        for (let i = 0; i < args.length; i += 2) {
          pairs.push({ range: flattenScalars([args[i]]), crit: asScalar(args[i + 1]) });
        }
        const len = pairs[0].range.length;
        let count = 0;
        for (let i = 0; i < len; i++) {
          if (pairs.every((p) => matchesCriteria(p.range[i] ?? '', p.crit))) count++;
        }
        traces.push(`COUNTIFS matched ${count} rows`);
        return { kind: 'scalar', val: count };
      }

      case 'AVERAGEIF': {
        if (args.length < 2) return { kind: 'scalar', val: '#VALUE!' };
        const critRange = flattenScalars([args[0]]);
        const criteria = asScalar(args[1]);
        const avgRange = args[2] ? flattenScalars([args[2]]) : critRange;
        let sum = 0;
        let count = 0;
        for (let i = 0; i < critRange.length; i++) {
          if (matchesCriteria(critRange[i], criteria)) {
            const n = toNumber(avgRange[i] ?? '');
            if (n !== null) {
              sum += n;
              count++;
            }
          }
        }
        if (count === 0) return { kind: 'scalar', val: '#DIV/0!' };
        return { kind: 'scalar', val: Number((sum / count).toFixed(4)) };
      }

      case 'AVERAGEIFS': {
        if (args.length < 3 || (args.length - 1) % 2 !== 0) return { kind: 'scalar', val: '#VALUE!' };
        const avgRange = flattenScalars([args[0]]);
        const pairs: { range: CellScalar[]; crit: CellScalar }[] = [];
        for (let i = 1; i < args.length; i += 2) {
          pairs.push({ range: flattenScalars([args[i]]), crit: asScalar(args[i + 1]) });
        }
        let sum = 0;
        let count = 0;
        for (let i = 0; i < avgRange.length; i++) {
          if (pairs.every((p) => matchesCriteria(p.range[i] ?? '', p.crit))) {
            const n = toNumber(avgRange[i] ?? '');
            if (n !== null) {
              sum += n;
              count++;
            }
          }
        }
        if (count === 0) return { kind: 'scalar', val: '#DIV/0!' };
        return { kind: 'scalar', val: Number((sum / count).toFixed(4)) };
      }

      case 'ROUND': {
        const n = toNumber(asScalar(args[0]));
        const digits = args[1] ? Math.floor(toNumber(asScalar(args[1])) ?? 0) : 0;
        if (n === null) return { kind: 'scalar', val: '#VALUE!' };
        const factor = Math.pow(10, digits);
        return { kind: 'scalar', val: Math.round(n * factor) / factor };
      }

      case 'TRIM': {
        const s = toDisplayString(asScalar(args[0]));
        return { kind: 'scalar', val: s.trim().replace(/\s+/g, ' ') };
      }

      case 'CLEAN': {
        const s = toDisplayString(asScalar(args[0]));
        // Strip ASCII non-printable control characters (0-31)
        return { kind: 'scalar', val: s.replace(/[\x00-\x1F]/g, '') };
      }

      case 'UPPER': {
        return { kind: 'scalar', val: toDisplayString(asScalar(args[0])).toUpperCase() };
      }

      case 'LOWER': {
        return { kind: 'scalar', val: toDisplayString(asScalar(args[0])).toLowerCase() };
      }

      case 'PROPER': {
        const s = toDisplayString(asScalar(args[0])).toLowerCase();
        return {
          kind: 'scalar',
          val: s.replace(/\b\w/g, (c) => c.toUpperCase()),
        };
      }

      case 'LEN': {
        return { kind: 'scalar', val: toDisplayString(asScalar(args[0])).length };
      }

      case 'LEFT': {
        const s = toDisplayString(asScalar(args[0]));
        const n = args[1] ? Math.max(0, Math.floor(toNumber(asScalar(args[1])) ?? 1)) : 1;
        return { kind: 'scalar', val: s.slice(0, n) };
      }

      case 'RIGHT': {
        const s = toDisplayString(asScalar(args[0]));
        const n = args[1] ? Math.max(0, Math.floor(toNumber(asScalar(args[1])) ?? 1)) : 1;
        return { kind: 'scalar', val: n === 0 ? '' : s.slice(-n) };
      }

      case 'MID': {
        const s = toDisplayString(asScalar(args[0]));
        const start = Math.max(1, Math.floor(toNumber(asScalar(args[1])) ?? 1));
        const count = Math.max(0, Math.floor(toNumber(asScalar(args[2])) ?? 0));
        return { kind: 'scalar', val: s.slice(start - 1, start - 1 + count) };
      }

      case 'CONCAT':
      case 'CONCATENATE': {
        return {
          kind: 'scalar',
          val: flattenScalars(args).map(toDisplayString).join(''),
        };
      }

      case 'VALUE': {
        const n = toNumber(asScalar(args[0]));
        return { kind: 'scalar', val: n === null ? '#VALUE!' : n };
      }

      case 'YEAR':
      case 'MONTH':
      case 'DAY': {
        const rawDate = toDisplayString(asScalar(args[0])).trim();
        const m = rawDate.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
        if (!m) {
          const d = new Date(rawDate);
          if (Number.isNaN(d.getTime())) return { kind: 'scalar', val: '#VALUE!' };
          if (fn === 'YEAR') return { kind: 'scalar', val: d.getFullYear() };
          if (fn === 'MONTH') return { kind: 'scalar', val: d.getMonth() + 1 };
          return { kind: 'scalar', val: d.getDate() };
        }
        if (fn === 'YEAR') return { kind: 'scalar', val: Number(m[1]) };
        if (fn === 'MONTH') return { kind: 'scalar', val: Number(m[2]) };
        return { kind: 'scalar', val: Number(m[3]) };
      }

      case 'TEXT': {
        const val = asScalar(args[0]);
        const fmt = args[1] ? toDisplayString(asScalar(args[1])) : '';
        if (/yyyy-mm/i.test(fmt)) {
          const s = toDisplayString(val);
          const m = s.match(/^(\d{4})-(\d{1,2})/);
          if (m) return { kind: 'scalar', val: `${m[1]}-${m[2].padStart(2, '0')}` };
        }
        const n = toNumber(val);
        if (n !== null && fmt.includes('%')) {
          return { kind: 'scalar', val: `${(n * 100).toFixed(1)}%` };
        }
        if (n !== null && fmt.includes('$')) {
          return { kind: 'scalar', val: `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}` };
        }
        return { kind: 'scalar', val: toDisplayString(val) };
      }

      default:
        return { kind: 'scalar', val: '#NAME?' };
    }
  };

  // Recursive descent parser with operator precedence
  const parseComparison = (): EvalNodeValue => {
    let left = parseConcat();
    while (peek()?.type === 'op' && ['=', '<>', '!=', '>', '<', '>=', '<='].includes(peek()!.value)) {
      const op = consume().value;
      const right = parseConcat();
      const l = asScalar(left);
      const r = asScalar(right);
      if (isExcelError(l)) {
        left = { kind: 'scalar', val: l };
        continue;
      }
      if (isExcelError(r)) {
        left = { kind: 'scalar', val: r };
        continue;
      }
      if (op === '=') {
        left = { kind: 'scalar', val: valuesEqual(l, r) };
      } else if (op === '<>' || op === '!=') {
        left = { kind: 'scalar', val: !valuesEqual(l, r) };
      } else {
        const ln = toNumber(l);
        const rn = toNumber(r);
        let res = false;
        if (ln !== null && rn !== null) {
          if (op === '>') res = ln > rn;
          else if (op === '>=') res = ln >= rn;
          else if (op === '<') res = ln < rn;
          else if (op === '<=') res = ln <= rn;
        } else {
          const ls = normalizeText(l);
          const rs = normalizeText(r);
          if (op === '>') res = ls > rs;
          else if (op === '>=') res = ls >= rs;
          else if (op === '<') res = ls < rs;
          else if (op === '<=') res = ls <= rs;
        }
        left = { kind: 'scalar', val: res };
      }
    }
    return left;
  };

  const parseConcat = (): EvalNodeValue => {
    let left = parseAddSub();
    while (peek()?.type === 'op' && peek()!.value === '&') {
      consume();
      const right = parseAddSub();
      const l = asScalar(left);
      const r = asScalar(right);
      if (isExcelError(l)) {
        left = { kind: 'scalar', val: l };
      } else if (isExcelError(r)) {
        left = { kind: 'scalar', val: r };
      } else {
        left = { kind: 'scalar', val: toDisplayString(l) + toDisplayString(r) };
      }
    }
    return left;
  };

  const parseAddSub = (): EvalNodeValue => {
    let left = parseMulDiv();
    while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
      const op = consume().value;
      const right = parseMulDiv();
      const l = asScalar(left);
      const r = asScalar(right);
      if (isExcelError(l)) {
        left = { kind: 'scalar', val: l };
        continue;
      }
      if (isExcelError(r)) {
        left = { kind: 'scalar', val: r };
        continue;
      }
      const ln = toNumber(l);
      const rn = toNumber(r);
      if (ln === null || rn === null) {
        left = { kind: 'scalar', val: '#VALUE!' };
      } else {
        left = { kind: 'scalar', val: op === '+' ? ln + rn : ln - rn };
      }
    }
    return left;
  };

  const parseMulDiv = (): EvalNodeValue => {
    let left = parsePower();
    while (peek()?.type === 'op' && (peek()!.value === '*' || peek()!.value === '/')) {
      const op = consume().value;
      const right = parsePower();
      const l = asScalar(left);
      const r = asScalar(right);
      if (isExcelError(l)) {
        left = { kind: 'scalar', val: l };
        continue;
      }
      if (isExcelError(r)) {
        left = { kind: 'scalar', val: r };
        continue;
      }
      const ln = toNumber(l);
      const rn = toNumber(r);
      if (ln === null || rn === null) {
        left = { kind: 'scalar', val: '#VALUE!' };
      } else if (op === '/' && rn === 0) {
        left = { kind: 'scalar', val: '#DIV/0!' };
      } else {
        left = { kind: 'scalar', val: op === '*' ? ln * rn : ln / rn };
      }
    }
    return left;
  };

  const parsePower = (): EvalNodeValue => {
    let left = parseUnary();
    if (peek()?.type === 'op' && peek()!.value === '^') {
      consume();
      const right = parsePower();
      const ln = toNumber(asScalar(left));
      const rn = toNumber(asScalar(right));
      if (ln === null || rn === null) return { kind: 'scalar', val: '#VALUE!' };
      left = { kind: 'scalar', val: Math.pow(ln, rn) };
    }
    return left;
  };

  const parseUnary = (): EvalNodeValue => {
    if (peek()?.type === 'op' && (peek()!.value === '-' || peek()!.value === '+')) {
      const op = consume().value;
      const inner = parseUnary();
      const v = asScalar(inner);
      if (isExcelError(v)) return { kind: 'scalar', val: v };
      const n = toNumber(v);
      if (n === null) return { kind: 'scalar', val: '#VALUE!' };
      return { kind: 'scalar', val: op === '-' ? -n : n };
    }
    return parsePrimary();
  };

  const parsePrimary = (): EvalNodeValue => {
    const tok = peek();
    if (!tok) return { kind: 'scalar', val: '#VALUE!' };

    if (tok.type === 'number') {
      consume();
      return { kind: 'scalar', val: Number(tok.value) };
    }
    if (tok.type === 'string') {
      consume();
      return { kind: 'scalar', val: tok.value };
    }
    if (tok.type === 'bool') {
      consume();
      return { kind: 'scalar', val: tok.value.toUpperCase() === 'TRUE' };
    }
    if (tok.type === 'ref') {
      consume();
      return evalRef(tok.value);
    }
    if (tok.type === 'ident') {
      consume();
      if (peek()?.type === 'lparen') {
        consume(); // '('
        const args: EvalNodeValue[] = [];
        if (peek()?.type !== 'rparen') {
          while (pos < tokens.length) {
            args.push(parseComparison());
            if (peek()?.type === 'comma') {
              consume();
            } else {
              break;
            }
          }
        }
        if (peek()?.type === 'rparen') consume();
        return callFunction(tok.value, args);
      }
      return { kind: 'scalar', val: '#NAME?' };
    }
    if (tok.type === 'lparen') {
      consume();
      const inner = parseComparison();
      if (peek()?.type === 'rparen') consume();
      return inner;
    }

    consume();
    return { kind: 'scalar', val: '#ERROR!' };
  };

  try {
    if (tokens.length === 0) {
      return { value: '', display: '', isError: false };
    }
    const resultNode = parseComparison();
    const scalar = asScalar(resultNode);
    return {
      value: scalar,
      display: toDisplayString(scalar),
      isError: isExcelError(scalar),
      trace: traces.length > 0 ? traces[traces.length - 1] : undefined,
    };
  } catch {
    return {
      value: '#ERROR!',
      display: '#ERROR!',
      isError: true,
      trace: 'Check parentheses, commas, and quotation marks in your formula.',
    };
  }
}
