import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  Play,
  Search,
} from 'lucide-react';
import { WorkbookData } from '../lib/excelFormulaEngine';
import { ExcelPreset, ExcelSimulator } from './ExcelSimulator';

export interface FormulaArgument {
  name: string;
  required: boolean;
  description: string;
}

export interface FormulaStep {
  title: string;
  detail: string;
  formula?: string;
  targetCell?: string;
}

export interface ExcelFormulaGuide {
  id: string;
  name: string;
  category: 'Lookup' | 'Aggregation' | 'Logic & Errors' | 'Text & Cleaning';
  tagline: string;
  syntax: string;
  whenToUse: string;
  arguments: FormulaArgument[];
  steps: FormulaStep[];
  commonPitfall: string;
  defaultCell: string;
  workbook: WorkbookData;
  presets: ExcelPreset[];
}

const LOOKUP_WB: WorkbookData = {
  activeSheet: 'Orders',
  sheets: {
    Orders: {
      name: 'Orders',
      columns: ['A', 'B', 'C', 'D', 'E'],
      rowCount: 6,
      cells: {
        A1: 'Product_ID',
        B1: 'Order_ID',
        C1: 'Qty',
        D1: 'Lookup_Result',
        E1: 'Safe_Result',
        A2: 'P-102',
        B2: 'ORD-201',
        C2: '2',
        D2: '=VLOOKUP(A2, Products!$A$2:$D$5, 3, FALSE)',
        E2: '=IFERROR(VLOOKUP(A2, Products!$A$2:$D$5, 3, FALSE), "Unmapped")',
        A3: 'P-101',
        B3: 'ORD-202',
        C3: '5',
        D3: '',
        E3: '',
        A4: 'P-104',
        B4: 'ORD-203',
        C4: '3',
        D4: '=INDEX(Products!$C$2:$C$5, MATCH(A4, Products!$A$2:$A$5, 0))',
        E4: '',
        A5: 'P-999',
        B5: 'ORD-204',
        C5: '1',
        D5: '=VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE)',
        E5: '=IFERROR(VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE), "Not Found")',
        A6: 'P-103',
        B6: 'ORD-205',
        C6: '2',
        D6: '',
        E6: '',
      },
    },
    Products: {
      name: 'Products',
      columns: ['A', 'B', 'C', 'D'],
      rowCount: 5,
      cells: {
        A1: 'Product_ID',
        B1: 'Product_Name',
        C1: 'Unit_Cost',
        D1: 'Category',
        A2: 'P-101',
        B2: 'Wireless Mouse',
        C2: '24',
        D2: 'Accessories',
        A3: 'P-102',
        B3: '4K Monitor',
        C3: '280',
        D3: 'Hardware',
        A4: 'P-103',
        B4: 'Mechanical Keyboard',
        C4: '95',
        D4: 'Accessories',
        A5: 'P-104',
        B5: 'USB-C Hub Pro',
        C5: '45',
        D5: 'Accessories',
      },
    },
  },
};

const SALES_AGG_WB: WorkbookData = {
  activeSheet: 'Sales',
  sheets: {
    Sales: {
      name: 'Sales',
      columns: ['A', 'B', 'C', 'D', 'E', 'F'],
      rowCount: 7,
      cells: {
        A1: 'Client_Raw',
        B1: 'Category',
        C1: 'Region',
        D1: 'Units',
        E1: 'Revenue',
        F1: 'Practice_Output',
        A2: '  acme corp ',
        B2: 'Electronics',
        C2: 'West',
        D2: '4',
        E2: '2400',
        F2: '=PROPER(TRIM(A2))',
        A3: 'northstar retail',
        B3: 'Software',
        C3: 'North',
        D3: '2',
        E3: '1150',
        F3: '=IFS(E3>=2000, "Priority VIP", E3>=1000, "High Value", TRUE, "Standard")',
        A4: 'bluewave llc',
        B4: 'Electronics',
        C4: 'West',
        D4: '3',
        E4: '1650',
        F4: '=IF(E4>1500, "Enterprise", "Standard")',
        A5: 'apex logistics',
        B5: 'Electronics',
        C5: 'East',
        D5: '1',
        E5: '720',
        F5: '',
        A6: 'Practice Summary 1:',
        B6: '',
        C6: '',
        D6: '',
        E6: '=SUMIFS(E2:E5, B2:B5, "Electronics", C2:C5, "West")',
        F6: '=COUNTIFS(B2:B5, "Electronics", E2:E5, ">1000")',
        A7: 'Practice Summary 2:',
        B7: '',
        C7: '',
        D7: '',
        E7: '=AVERAGE(E2:E5)',
        F7: '=MEDIAN(E2:E5)',
      },
    },
  },
};

export const EXCEL_FORMULA_GUIDES: ExcelFormulaGuide[] = [
  {
    id: 'vlookup',
    name: 'VLOOKUP',
    category: 'Lookup',
    tagline: 'Pull matching prices, names, or attributes from another table using a shared key.',
    syntax: '=VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])',
    whenToUse:
      'Use VLOOKUP when your lookup key (like Product_ID) is in the first column of a reference sheet and you want to pull a corresponding value from a column to its right.',
    arguments: [
      {
        name: 'lookup_value',
        required: true,
        description: 'The key you want to search for (e.g. A2 containing "P-102").',
      },
      {
        name: 'table_array',
        required: true,
        description:
          'The lookup range starting with the key column (e.g. Products!$A$2:$D$5). Lock with $ signs before copying down.',
      },
      {
        name: 'col_index_num',
        required: true,
        description:
          'Which column number inside table_array to return (1 = Product_ID, 2 = Product_Name, 3 = Unit_Cost).',
      },
      {
        name: 'range_lookup',
        required: false,
        description:
          'Always pass FALSE (or 0) for an exact ID/text match. Omitting it defaults to TRUE (approximate match)!',
      },
    ],
    steps: [
      {
        title: 'Pick the key cell to match',
        detail:
          'Start on Orders!D3 and reference A3 ("P-101") as the lookup_value.',
      },
      {
        title: 'Lock the reference table range',
        detail:
          'Point table_array to Products!$A$2:$D$5 so the lookup column (A) is leftmost and the range stays fixed.',
      },
      {
        title: 'Choose the return column & force exact match',
        detail:
          'Use 3 for Unit_Cost and FALSE for exact matching, then run it in the simulator.',
        formula: '=VLOOKUP(A3, Products!$A$2:$D$5, 3, FALSE)',
        targetCell: 'D3',
      },
      {
        title: 'Verify what happens on an unmatched ID',
        detail:
          'Row 5 has Product_ID P-999 which is missing from Products, producing #N/A unless wrapped in IFERROR.',
        formula: '=VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE)',
        targetCell: 'D5',
      },
    ],
    commonPitfall:
      'Forgetting FALSE at the end! Without FALSE, VLOOKUP assumes the first column is sorted ascending and silently returns the wrong row on partial matches.',
    defaultCell: 'D2',
    workbook: LOOKUP_WB,
    presets: [
      {
        label: 'Get Unit Cost (Col 3)',
        targetSheet: 'Orders',
        targetCell: 'D3',
        formula: '=VLOOKUP(A3, Products!$A$2:$D$5, 3, FALSE)',
        hint: 'Matches P-101 in Products and returns Unit_Cost (24).',
      },
      {
        label: 'Get Product Name (Col 2)',
        targetSheet: 'Orders',
        targetCell: 'D3',
        formula: '=VLOOKUP(A3, Products!$A$2:$D$5, 2, FALSE)',
        hint: 'Change col_index_num to 2 to return "Wireless Mouse".',
      },
      {
        label: 'See #N/A on Missing ID',
        targetSheet: 'Orders',
        targetCell: 'D5',
        formula: '=VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE)',
        hint: 'P-999 does not exist in Products, returning #N/A.',
      },
    ],
  },
  {
    id: 'index_match',
    name: 'INDEX / MATCH',
    category: 'Lookup',
    tagline: 'Two-part lookup that never breaks when columns are inserted and can search left or right.',
    syntax: '=INDEX(return_range, MATCH(lookup_value, lookup_range, 0))',
    whenToUse:
      'Use INDEX + MATCH whenever the return column sits to the left of your lookup column, or in production workbooks where inserting columns would break a hard-coded VLOOKUP column number.',
    arguments: [
      {
        name: 'return_range (inside INDEX)',
        required: true,
        description: 'The column containing the final value you want back (e.g. Products!$C$2:$C$5).',
      },
      {
        name: 'lookup_value (inside MATCH)',
        required: true,
        description: 'The key value in your current row (e.g. A4 containing "P-104").',
      },
      {
        name: 'lookup_range (inside MATCH)',
        required: true,
        description: 'The single column where MATCH searches for that key (e.g. Products!$A$2:$A$5).',
      },
      {
        name: 'match_type',
        required: false,
        description: 'Use 0 for an exact match (recommended for IDs and names).',
      },
    ],
    steps: [
      {
        title: 'Find the row position with MATCH',
        detail:
          'MATCH(A4, Products!$A$2:$A$5, 0) searches "P-104" in column A and returns row position 4.',
        formula: '=MATCH(A4, Products!$A$2:$A$5, 0)',
        targetCell: 'E4',
      },
      {
        title: 'Pass that position into INDEX',
        detail:
          'INDEX(Products!$C$2:$C$5, 4) pulls the 4th item from Unit_Cost ($C$2:$C$5), returning 45.',
        formula: '=INDEX(Products!$C$2:$C$5, MATCH(A4, Products!$A$2:$A$5, 0))',
        targetCell: 'D4',
      },
      {
        title: 'Try looking up Category (Column D)',
        detail:
          'Swap return_range to Products!$D$2:$D$5 without counting column numbers.',
        formula: '=INDEX(Products!$D$2:$D$5, MATCH(A6, Products!$A$2:$A$5, 0))',
        targetCell: 'D6',
      },
    ],
    commonPitfall:
      'Mismatched range lengths! Make sure return_range (e.g. rows 2:5) and lookup_range (rows 2:5) start and end on the exact same row numbers.',
    defaultCell: 'D4',
    workbook: LOOKUP_WB,
    presets: [
      {
        label: 'Step 1: Test MATCH Position',
        targetSheet: 'Orders',
        targetCell: 'E4',
        formula: '=MATCH(A4, Products!$A$2:$A$5, 0)',
        hint: 'MATCH returns 4 because P-104 is the 4th item in A2:A5.',
      },
      {
        label: 'Step 2: Full INDEX + MATCH',
        targetSheet: 'Orders',
        targetCell: 'D4',
        formula: '=INDEX(Products!$C$2:$C$5, MATCH(A4, Products!$A$2:$A$5, 0))',
        hint: 'Combines INDEX and MATCH to return Unit_Cost 45.',
      },
      {
        label: 'Pull Category on Row 6',
        targetSheet: 'Orders',
        targetCell: 'D6',
        formula: '=INDEX(Products!$D$2:$D$5, MATCH(A6, Products!$A$2:$A$5, 0))',
        hint: 'Looks up P-103 and returns "Accessories".',
      },
    ],
  },
  {
    id: 'xlookup',
    name: 'XLOOKUP',
    category: 'Lookup',
    tagline: 'Modern Excel lookup with exact match by default and a built-in not-found fallback.',
    syntax: '=XLOOKUP(lookup_value, lookup_array, return_array, [if_not_found], [match_mode])',
    whenToUse:
      'Prefer XLOOKUP in Microsoft 365 / Excel 2021+ for cleaner, safer lookups without wrapping IFERROR or counting columns.',
    arguments: [
      {
        name: 'lookup_value',
        required: true,
        description: 'Key to look up (e.g. A5 containing "P-999").',
      },
      {
        name: 'lookup_array',
        required: true,
        description: 'Column to search (supports structured refs like Products[Product_ID]).',
      },
      {
        name: 'return_array',
        required: true,
        description: 'Column to return from (e.g. Products[Category] or Products!$D$2:$D$5).',
      },
      {
        name: 'if_not_found',
        required: false,
        description: 'Fallback text/number returned instead of #N/A (e.g. "Missing Product").',
      },
    ],
    steps: [
      {
        title: 'Specify lookup and return columns separately',
        detail:
          'Unlike VLOOKUP, you only select the key column and the result column—no full table counting.',
        formula: '=XLOOKUP(A3, Products!$A$2:$A$5, Products!$B$2:$B$5, "Missing")',
        targetCell: 'D3',
      },
      {
        title: 'Use built-in fallback on missing IDs',
        detail:
          'Test row 5 ("P-999") to see XLOOKUP return "Missing Product" cleanly instead of #N/A.',
        formula: '=XLOOKUP(A5, Products!$A$2:$A$5, Products!$C$2:$C$5, "Missing Product")',
        targetCell: 'E5',
      },
      {
        title: 'Use readable Table[Column] syntax',
        detail:
          'Structured references like Products[Product_ID] make formulas self-documenting.',
        formula: '=XLOOKUP(A6, Products[Product_ID], Products[Category], "Missing")',
        targetCell: 'D6',
      },
    ],
    commonPitfall:
      'Remember XLOOKUP is not supported in older Excel 2016/2019 desktop versions—use INDEX/MATCH when sharing files with legacy Excel users.',
    defaultCell: 'D3',
    workbook: LOOKUP_WB,
    presets: [
      {
        label: 'XLOOKUP Product Name',
        targetSheet: 'Orders',
        targetCell: 'D3',
        formula: '=XLOOKUP(A3, Products!$A$2:$A$5, Products!$B$2:$B$5, "Missing")',
        hint: 'Returns "Wireless Mouse" for P-101.',
      },
      {
        label: 'Built-in Fallback (P-999)',
        targetSheet: 'Orders',
        targetCell: 'E5',
        formula: '=XLOOKUP(A5, Products!$A$2:$A$5, Products!$C$2:$C$5, "Missing Product")',
        hint: 'Returns "Missing Product" safely without needing IFERROR.',
      },
      {
        label: 'Structured Table XLOOKUP',
        targetSheet: 'Orders',
        targetCell: 'D6',
        formula: '=XLOOKUP(A6, Products[Product_ID], Products[Category], "Missing")',
        hint: 'Returns "Accessories" using readable column names.',
      },
    ],
  },
  {
    id: 'sumifs',
    name: 'SUMIFS & COUNTIFS',
    category: 'Aggregation',
    tagline: 'Calculate totals and record counts across multiple filter conditions simultaneously.',
    syntax: '=SUMIFS(sum_range, criteria_range1, criteria1, [criteria_range2, criteria2], ...)',
    whenToUse:
      'Use SUMIFS and COUNTIFS to build KPI summary tables (e.g. Electronics Revenue in the West region, or Orders above $1,000) directly from raw transaction logs.',
    arguments: [
      {
        name: 'sum_range',
        required: true,
        description:
          'Numeric column to sum (Notice: in SUMIFS, sum_range comes FIRST—unlike single-condition SUMIF!).',
      },
      {
        name: 'criteria_range1',
        required: true,
        description: 'First filter column (e.g. B2:B5 for Category).',
      },
      {
        name: 'criteria1',
        required: true,
        description: 'Condition to match (e.g. "Electronics" or ">1000").',
      },
    ],
    steps: [
      {
        title: 'Put the sum column first',
        detail:
          'Select E2:E5 (Revenue) as the first argument of SUMIFS.',
      },
      {
        title: 'Add Category + Region criteria pairs',
        detail:
          'Filter B2:B5 by "Electronics" and C2:C5 by "West" to sum rows 2 and 4 (2400 + 1650 = 4050).',
        formula: '=SUMIFS(E2:E5, B2:B5, "Electronics", C2:C5, "West")',
        targetCell: 'E6',
      },
      {
        title: 'Combine text and numeric comparisons',
        detail:
          'Count Electronics orders over $1,000 by wrapping comparison operators in quotes: ">1000".',
        formula: '=COUNTIFS(B2:B5, "Electronics", E2:E5, ">1000")',
        targetCell: 'F6',
      },
    ],
    commonPitfall:
      'Writing >1000 without quotes causes a syntax error. Numeric comparisons inside SUMIFS/COUNTIFS must be strings like ">1000" or ">="&G1.',
    defaultCell: 'E6',
    workbook: SALES_AGG_WB,
    presets: [
      {
        label: 'West Electronics Revenue',
        targetSheet: 'Sales',
        targetCell: 'E6',
        formula: '=SUMIFS(E2:E5, B2:B5, "Electronics", C2:C5, "West")',
        hint: 'Sums rows 2 and 4 = 4050.',
      },
      {
        label: 'Count Orders > $1,000',
        targetSheet: 'Sales',
        targetCell: 'F6',
        formula: '=COUNTIFS(B2:B5, "Electronics", E2:E5, ">1000")',
        hint: 'Finds 2 Electronics orders above $1,000.',
      },
      {
        label: 'Average Software Revenue',
        targetSheet: 'Sales',
        targetCell: 'E7',
        formula: '=AVERAGEIFS(E2:E5, B2:B5, "Software")',
        hint: 'Computes average revenue for Software orders.',
      },
    ],
  },
  {
    id: 'if_ifs',
    name: 'IF & IFS',
    category: 'Logic & Errors',
    tagline: 'Segment rows into business tiers or flags based on one or more logical rules.',
    syntax: '=IFS(condition1, value1, condition2, value2, ..., TRUE, default_value)',
    whenToUse:
      'Use IF for a binary split (e.g. High vs. Standard) and IFS to cleanly evaluate 3+ tiers without unreadable nested IF(...) parentheses.',
    arguments: [
      {
        name: 'condition1',
        required: true,
        description: 'A logical test returning TRUE or FALSE (e.g. E3>=2000).',
      },
      {
        name: 'value1',
        required: true,
        description: 'Output when condition1 is TRUE (e.g. "Priority VIP").',
      },
      {
        name: 'TRUE, default_value',
        required: false,
        description: 'Always end IFS with TRUE as a catch-all fallback so unmatched rows never show #N/A.',
      },
    ],
    steps: [
      {
        title: 'Write a basic two-way IF test',
        detail:
          'Check whether Revenue in E4 exceeds 1500 and label it "Enterprise" or "Standard".',
        formula: '=IF(E4>1500, "Enterprise", "Standard")',
        targetCell: 'F4',
      },
      {
        title: 'Order IFS thresholds from highest to lowest',
        detail:
          'Check >=2000 before >=1000 so a 2400 order gets labeled "Priority VIP" instead of stopping at "High Value".',
        formula: '=IFS(E2>=2000, "Priority VIP", E2>=1000, "High Value", TRUE, "Standard")',
        targetCell: 'F5',
      },
    ],
    commonPitfall:
      'Evaluating thresholds in ascending order! Checking E2>=1000 before E2>=2000 traps 2400 in the lower tier because IFS stops at the first TRUE condition.',
    defaultCell: 'F3',
    workbook: SALES_AGG_WB,
    presets: [
      {
        label: 'Binary IF Check',
        targetSheet: 'Sales',
        targetCell: 'F4',
        formula: '=IF(E4>1500, "Enterprise", "Standard")',
        hint: 'Returns "Enterprise" since E4 (1650) > 1500.',
      },
      {
        label: '3-Tier IFS Classification',
        targetSheet: 'Sales',
        targetCell: 'F5',
        formula: '=IFS(E5>=2000, "Priority VIP", E5>=1000, "High Value", TRUE, "Standard")',
        hint: 'E5 is 720, falling through to the TRUE fallback ("Standard").',
      },
    ],
  },
  {
    id: 'iferror',
    name: 'IFERROR',
    category: 'Logic & Errors',
    tagline: 'Shield dashboards from #N/A and #DIV/0! errors so downstream totals never break.',
    syntax: '=IFERROR(value_or_formula, value_if_error)',
    whenToUse:
      'Wrap division formulas (Profit / Revenue) or legacy VLOOKUPs inside IFERROR so a missing SKU or zero denominator never breaks your SUM() KPI cards.',
    arguments: [
      {
        name: 'value_or_formula',
        required: true,
        description: 'The primary expression to evaluate (e.g. VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE)).',
      },
      {
        name: 'value_if_error',
        required: true,
        description: 'Fallback value returned if the formula errors (e.g. 0 or "Unmapped").',
      },
    ],
    steps: [
      {
        title: 'Observe an unprotected #N/A error',
        detail:
          'Cell D5 runs VLOOKUP on P-999 and outputs #N/A, which would break any SUM(D2:D5) total.',
        formula: '=SUM(D2:D5)',
        targetCell: 'D6',
      },
      {
        title: 'Wrap the lookup in IFERROR',
        detail:
          'Cell E5 catches #N/A and returns "Not Found" (or 0 for numeric columns) so totals stay clean.',
        formula: '=IFERROR(VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE), 0)',
        targetCell: 'E5',
      },
    ],
    commonPitfall:
      'Overusing IFERROR to hide real formula typos (#NAME? or broken sheet references). Use it intentionally for expected missing keys or zero denominators.',
    defaultCell: 'E5',
    workbook: LOOKUP_WB,
    presets: [
      {
        label: 'Unprotected SUM Error',
        targetSheet: 'Orders',
        targetCell: 'D6',
        formula: '=SUM(D2:D5)',
        hint: 'Notice how #N/A in D5 contaminates SUM(D2:D5)!',
      },
      {
        label: 'Safe IFERROR Lookup',
        targetSheet: 'Orders',
        targetCell: 'E5',
        formula: '=IFERROR(VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE), "Unmapped")',
        hint: 'Replaces #N/A cleanly with "Unmapped".',
      },
    ],
  },
  {
    id: 'sum_avg_median',
    name: 'SUM, AVERAGE & MEDIAN',
    category: 'Aggregation',
    tagline: 'Compute totals and compare outlier-sensitive Mean vs. outlier-resistant Median.',
    syntax: '=SUM(range)  |  =AVERAGE(range)  |  =MEDIAN(range)',
    whenToUse:
      'Use SUM for additive totals (Revenue, Units), and always compare AVERAGE against MEDIAN on commercial data like Order Value or Session Duration where outliers skew averages.',
    arguments: [
      {
        name: 'number1 / range',
        required: true,
        description: 'Range of numeric cells to aggregate (e.g. E2:E5). Empty cells and text are ignored.',
      },
    ],
    steps: [
      {
        title: 'Total Revenue with SUM',
        detail:
          'Sum all four order revenues in E2:E5 (2400 + 1150 + 1650 + 720 = 5920).',
        formula: '=SUM(E2:E5)',
        targetCell: 'E6',
      },
      {
        title: 'Compare AVERAGE vs MEDIAN',
        detail:
          'Run AVERAGE(E2:E5) in E7 and MEDIAN(E2:E5) in F7—then double-click E2 and change 2400 to 24000 to watch AVERAGE jump while MEDIAN barely moves!',
        formula: '=AVERAGE(E2:E5)',
        targetCell: 'E7',
      },
    ],
    commonPitfall:
      'Averaging percentages or margins across rows (AVERAGE of Margin % gives equal weight to tiny $10 orders and huge $10,000 orders). Always calculate SUM(Profit) / SUM(Revenue) instead.',
    defaultCell: 'E7',
    workbook: SALES_AGG_WB,
    presets: [
      {
        label: 'Total Revenue (SUM)',
        targetSheet: 'Sales',
        targetCell: 'E6',
        formula: '=SUM(E2:E5)',
        hint: 'Sums E2 through E5 = 5920.',
      },
      {
        label: 'Mean Revenue (AVERAGE)',
        targetSheet: 'Sales',
        targetCell: 'E7',
        formula: '=AVERAGE(E2:E5)',
        hint: 'Average of the 4 orders = 1480.',
      },
      {
        label: 'Median Revenue (MEDIAN)',
        targetSheet: 'Sales',
        targetCell: 'F7',
        formula: '=MEDIAN(E2:E5)',
        hint: 'Middle value of [720, 1150, 1650, 2400] = 1400.',
      },
    ],
  },
  {
    id: 'trim_proper',
    name: 'TRIM & PROPER',
    category: 'Text & Cleaning',
    tagline: 'Strip extra whitespace and normalize messy CRM capitalization in one formula.',
    syntax: '=PROPER(TRIM(text_cell))',
    whenToUse:
      'Run TRIM and PROPER on messy CSV or CRM imports before using VLOOKUP or Pivot Tables—hidden trailing spaces cause lookups to fail with #N/A!',
    arguments: [
      {
        name: 'text_cell',
        required: true,
        description: 'Cell containing raw uncleaned text (e.g. A2 containing "  acme corp ").',
      },
    ],
    steps: [
      {
        title: 'Trim leading and extra spaces',
        detail:
          'TRIM(A2) removes leading/trailing spaces and collapses multiple inner spaces into one.',
        formula: '=TRIM(A2)',
        targetCell: 'F2',
      },
      {
        title: 'Nest inside PROPER for clean Title Case',
        detail:
          'PROPER(TRIM(A2)) turns "  acme corp " into "Acme Corp" ready for executive tables.',
        formula: '=PROPER(TRIM(A2))',
        targetCell: 'F2',
      },
    ],
    commonPitfall:
      'Forgetting to Copy -> Paste Values after cleaning if you delete the original raw column—always paste values or keep Raw_Data intact.',
    defaultCell: 'F2',
    workbook: SALES_AGG_WB,
    presets: [
      {
        label: 'TRIM Only',
        targetSheet: 'Sales',
        targetCell: 'F2',
        formula: '=TRIM(A2)',
        hint: 'Removes spaces around "  acme corp " -> "acme corp".',
      },
      {
        label: 'PROPER(TRIM(...))',
        targetSheet: 'Sales',
        targetCell: 'F2',
        formula: '=PROPER(TRIM(A2))',
        hint: 'Cleans spaces and capitalizes -> "Acme Corp".',
      },
      {
        label: 'UPPER Case Code',
        targetSheet: 'Sales',
        targetCell: 'F3',
        formula: '=UPPER(TRIM(A3))',
        hint: 'Standardizes A3 into "NORTHSTAR RETAIL".',
      },
    ],
  },
];

export interface ExcelFormulaHelpProps {
  initialFunctionId?: string;
  className?: string;
}

export function ExcelFormulaHelp({
  initialFunctionId = 'vlookup',
  className = '',
}: ExcelFormulaHelpProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string>(initialFunctionId);
  const [injectedFormula, setInjectedFormula] = useState<{
    formula: string;
    targetCell?: string;
    timestamp: number;
  } | null>(null);

  const filteredGuides = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return EXCEL_FORMULA_GUIDES;
    return EXCEL_FORMULA_GUIDES.filter(
      (g) =>
        g.name.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q) ||
        g.syntax.toLowerCase().includes(q)
    );
  }, [searchTerm]);

  const activeGuide =
    EXCEL_FORMULA_GUIDES.find((g) => g.id === selectedId) ||
    filteredGuides[0] ||
    EXCEL_FORMULA_GUIDES[0];

  const handleTestFormula = (formula: string, targetCell?: string) => {
    setInjectedFormula({
      formula,
      targetCell: targetCell || activeGuide.defaultCell,
      timestamp: Date.now(),
    });
    setTimeout(() => {
      document.getElementById('formula-help-simulator')?.scrollIntoView({
        behavior: 'smooth',
        block: 'nearest',
      });
    }, 50);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Header & Interactive Function Selector */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-base sm:text-lg font-bold text-slate-900">
              <HelpCircle className="w-5 h-5 text-blue-600" />
              <span>Interactive Excel Formula Guide</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Select any core Data Analyst function below to review its arguments, step-by-step
              walkthrough, and test formulas live in the ExcelSimulator.
            </p>
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter formulas (e.g. VLOOKUP)..."
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        {/* Function Selector Tabs */}
        <div className="flex flex-wrap gap-2 pt-1">
          {filteredGuides.map((guide) => {
            const isSelected = activeGuide.id === guide.id;
            return (
              <button
                key={guide.id}
                type="button"
                onClick={() => {
                  setSelectedId(guide.id);
                  setInjectedFormula(null);
                }}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  isSelected
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {guide.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Guide Breakdown + Live Simulator */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Interactive Explanation, Arguments & Step-by-Step Guide */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <div className="text-xs text-slate-500 mb-1">
              {activeGuide.category} Function Guide
            </div>
            <h2 className="text-xl font-bold text-slate-900">{activeGuide.name}</h2>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
              {activeGuide.tagline}
            </p>
          </div>

          {/* Syntax Box */}
          <div className="rounded-lg bg-slate-900 text-slate-100 p-4 border border-slate-800">
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">
              Syntax
            </div>
            <code className="text-xs font-mono text-emerald-300 break-words leading-relaxed">
              {activeGuide.syntax}
            </code>
          </div>

          {/* When to use */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-1.5 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-blue-600" />
              When Analysts Use It
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {activeGuide.whenToUse}
            </p>
          </div>

          {/* Arguments Breakdown */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-2.5">
              Arguments Explained
            </h3>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {activeGuide.arguments.map((arg) => (
                <div key={arg.name} className="p-3 bg-white">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <code className="text-xs font-mono font-semibold text-indigo-800">
                      {arg.name}
                    </code>
                    <span className="text-[11px] text-slate-500">
                      {arg.required ? 'Required' : 'Optional'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">{arg.description}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-Step Interactive Walkthrough */}
          <div>
            <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wide mb-2.5 flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Step-by-Step Walkthrough
            </h3>
            <ol className="space-y-3">
              {activeGuide.steps.map((step, idx) => (
                <li
                  key={step.title}
                  className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="text-xs font-mono font-semibold text-blue-700 mt-0.5">
                      {String(idx + 1).padStart(2, '0')}.
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-semibold text-slate-900">
                        {step.title}
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </div>

                  {step.formula && (
                    <div className="pl-6 flex flex-wrap items-center justify-between gap-2 pt-1">
                      <code className="text-[11px] font-mono bg-white border border-slate-200 px-2 py-1 rounded text-slate-800 break-all">
                        {step.formula}
                      </code>
                      <button
                        type="button"
                        onClick={() => handleTestFormula(step.formula!, step.targetCell)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md transition-colors shrink-0"
                      >
                        <Play className="w-3 h-3" />
                        Try in Simulator
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
          </div>

          {/* Common Pitfall */}
          <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 text-xs text-slate-800 leading-relaxed flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-amber-900">Common Pitfall: </span>
              {activeGuide.commonPitfall}
            </div>
          </div>
        </section>

        {/* Right: Featured ExcelSimulator for Immediate Practice */}
        <div className="xl:col-span-7">
          <ExcelSimulator
            id="formula-help-simulator"
            title={`${activeGuide.name} Practice Sheet`}
            subtitle="Click any Try in Simulator button on the left, or edit cells and run your own formula below."
            initialWorkbook={activeGuide.workbook}
            defaultSelectedCell={activeGuide.defaultCell}
            presets={activeGuide.presets}
            injectedFormula={injectedFormula}
          />
        </div>
      </div>
    </div>
  );
}
