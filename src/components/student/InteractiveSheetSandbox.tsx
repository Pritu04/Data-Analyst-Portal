import React, { useMemo } from 'react';
import { WorkbookData } from '../../lib/excelFormulaEngine';
import { ExcelPreset, ExcelSimulator } from '../ExcelSimulator';

interface LessonWorkbookPreset {
  title: string;
  subtitle: string;
  defaultCell: string;
  workbook: WorkbookData;
  presets: ExcelPreset[];
}

const LOOKUP_WORKBOOK: LessonWorkbookPreset = {
  title: 'Excel Lookup Working Area (VLOOKUP, XLOOKUP, INDEX/MATCH, IFERROR)',
  subtitle:
    'Click any cell or preset below, edit inputs or formulas in the fx bar, and click Run Formula to verify the result.',
  defaultCell: 'D2',
  workbook: {
    activeSheet: 'Orders',
    sheets: {
      Orders: {
        name: 'Orders',
        columns: ['A', 'B', 'C', 'D', 'E', 'F'],
        rowCount: 6,
        cells: {
          A1: 'Product_ID',
          B1: 'Order_ID',
          C1: 'Qty',
          D1: 'VLOOKUP_Cost',
          E1: 'IFERROR_Cost',
          F1: 'XLOOKUP_Category',
          A2: 'P-102',
          B2: 'ORD-1001',
          C2: '2',
          D2: '=VLOOKUP(A2, Products!$A$2:$D$6, 3, FALSE)',
          E2: '=IFERROR(VLOOKUP(A2, Products!$A$2:$D$6, 3, FALSE), "Unmapped")',
          F2: '=XLOOKUP(A2, Products!$A$2:$A$6, Products!$D$2:$D$6, "Missing", 0)',
          A3: 'P-101',
          B3: 'ORD-1002',
          C3: '4',
          D3: '=VLOOKUP(A3, Products!$A$2:$D$6, 3, FALSE)',
          E3: '=IFERROR(VLOOKUP(A3, Products!$A$2:$D$6, 3, FALSE), "Unmapped")',
          F3: '=XLOOKUP(A3, Products!$A$2:$A$6, Products!$D$2:$D$6, "Missing", 0)',
          A4: 'P-104',
          B4: 'ORD-1003',
          C4: '1',
          D4: '=INDEX(Products!$C$2:$C$6, MATCH(A4, Products!$A$2:$A$6, 0))',
          E4: '=IFERROR(VLOOKUP(A4, Products!$A$2:$D$6, 3, FALSE), "Unmapped")',
          F4: '=XLOOKUP(A4, Products!$A$2:$A$6, Products!$D$2:$D$6, "Missing", 0)',
          A5: 'P-999',
          B5: 'ORD-1004',
          C5: '3',
          D5: '=VLOOKUP(A5, Products!$A$2:$D$6, 3, FALSE)',
          E5: '=IFERROR(VLOOKUP(A5, Products!$A$2:$D$6, 3, FALSE), "Unmapped")',
          F5: '=XLOOKUP(A5, Products!$A$2:$A$6, Products!$D$2:$D$6, "Missing", 0)',
          A6: 'P-105',
          B6: 'ORD-1005',
          C6: '1',
          D6: '',
          E6: '',
          F6: '',
        },
      },
      Products: {
        name: 'Products',
        columns: ['A', 'B', 'C', 'D'],
        rowCount: 6,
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
          A6: 'P-105',
          B6: 'Analytics Laptop',
          C6: '1150',
          D6: 'Hardware',
        },
      },
    },
  },
  presets: [
    {
      label: 'VLOOKUP Exact Match',
      targetSheet: 'Orders',
      targetCell: 'D6',
      formula: '=VLOOKUP(A6, Products!$A$2:$D$6, 3, FALSE)',
      hint: 'Looks up P-105 in Products column A and returns column 3 (Unit_Cost = 1150).',
    },
    {
      label: 'VLOOKUP Product Name',
      targetSheet: 'Orders',
      targetCell: 'D6',
      formula: '=VLOOKUP(A6, Products!$A$2:$D$6, 2, FALSE)',
      hint: 'Returns column 2 (Product_Name) instead of column 3.',
    },
    {
      label: 'Test #N/A Error',
      targetSheet: 'Orders',
      targetCell: 'D5',
      formula: '=VLOOKUP(A5, Products!$A$2:$D$6, 3, FALSE)',
      hint: 'P-999 does not exist in Products, so VLOOKUP returns #N/A.',
    },
    {
      label: 'Fix with IFERROR',
      targetSheet: 'Orders',
      targetCell: 'E5',
      formula: '=IFERROR(VLOOKUP(A5, Products!$A$2:$D$6, 3, FALSE), "Unmapped")',
      hint: 'Catches #N/A safely and returns "Unmapped".',
    },
    {
      label: 'INDEX + MATCH',
      targetSheet: 'Orders',
      targetCell: 'D4',
      formula: '=INDEX(Products!$C$2:$C$6, MATCH(A4, Products!$A$2:$A$6, 0))',
      hint: 'Finds row position via MATCH and pulls Unit_Cost with INDEX.',
    },
    {
      label: 'XLOOKUP Fallback',
      targetSheet: 'Orders',
      targetCell: 'F6',
      formula: '=XLOOKUP(A6, Products[Product_ID], Products[Category], "Missing", 0)',
      hint: 'Uses structured column references and built-in fallback.',
    },
  ],
};

const LOGIC_AGG_WORKBOOK: LessonWorkbookPreset = {
  title: 'Excel Formulas Working Area (SUMIFS, COUNTIFS, IF/IFS, TRIM/PROPER)',
  subtitle:
    'Edit revenue numbers, region names, or test conditional formulas like SUMIFS, IF, and PROPER(TRIM(...)) directly below.',
  defaultCell: 'F2',
  workbook: {
    activeSheet: 'Sales',
    sheets: {
      Sales: {
        name: 'Sales',
        columns: ['A', 'B', 'C', 'D', 'E', 'F'],
        rowCount: 7,
        cells: {
          A1: 'Raw_Client',
          B1: 'Category',
          C1: 'Region',
          D1: 'Order_Date',
          E1: 'Revenue',
          F1: 'Cleaned_Or_Check',
          A2: '  acme corp ',
          B2: 'Electronics',
          C2: 'West',
          D2: '2026-01-14',
          E2: '2400',
          F2: '=PROPER(TRIM(A2))',
          A3: 'northstar retail',
          B3: 'Software',
          C3: 'North',
          D3: '2026-01-22',
          E3: '1150',
          F3: '=IF(E3>1000, "Enterprise Order", "Standard Order")',
          A4: '  bluewave llc',
          B4: 'Electronics',
          C4: 'West',
          D4: '2026-02-05',
          E4: '1650',
          F4: '=TEXT(D4, "YYYY-MM")',
          A5: 'apex logistics',
          B5: 'Electronics',
          C5: 'East',
          D5: '2026-02-18',
          E5: '720',
          F5: '=IFS(E5>=2000, "Priority VIP", E5>=1000, "High Value", TRUE, "Standard")',
          A6: 'West Electronics Total:',
          B6: '',
          C6: '',
          D6: '',
          E6: '=SUMIFS(E2:E5, B2:B5, "Electronics", C2:C5, "West")',
          F6: '=COUNTIFS(B2:B5, "Electronics", E2:E5, ">1000")',
          A7: 'Avg Software Rev:',
          B7: '',
          C7: '',
          D7: '',
          E7: '=AVERAGEIF(B2:B5, "Software", E2:E5)',
          F7: '',
        },
      },
    },
  },
  presets: [
    {
      label: 'SUMIFS Multi-Criteria',
      targetSheet: 'Sales',
      targetCell: 'E6',
      formula: '=SUMIFS(E2:E5, B2:B5, "Electronics", C2:C5, "West")',
      hint: 'Sums Revenue where Category="Electronics" AND Region="West" (2400 + 1650 = 4050).',
    },
    {
      label: 'COUNTIFS > 1000',
      targetSheet: 'Sales',
      targetCell: 'F6',
      formula: '=COUNTIFS(B2:B5, "Electronics", E2:E5, ">1000")',
      hint: 'Counts Electronics orders with Revenue above 1000.',
    },
    {
      label: 'PROPER(TRIM(...))',
      targetSheet: 'Sales',
      targetCell: 'F2',
      formula: '=PROPER(TRIM(A2))',
      hint: 'Removes extra spaces from "  acme corp " and converts to Title Case.',
    },
    {
      label: 'IFS Tiering',
      targetSheet: 'Sales',
      targetCell: 'F5',
      formula: '=IFS(E5>=2000, "Priority VIP", E5>=1000, "High Value", TRUE, "Standard")',
      hint: 'Classifies E5 into Priority VIP, High Value, or Standard.',
    },
    {
      label: 'Structured SUMIFS',
      targetSheet: 'Sales',
      targetCell: 'E6',
      formula: '=SUMIFS(Sales[Revenue], Sales[Category], "Electronics", Sales[Region], "West")',
      hint: 'Same calculation using readable Sales[Column] table references.',
    },
  ],
};

const STATS_KPI_WORKBOOK: LessonWorkbookPreset = {
  title: 'Analytics & Statistics Working Area (AVERAGE, MEDIAN, Margin, Ratios)',
  subtitle:
    'Test outlier effects on Mean vs. Median or verify Revenue, Margin %, and Order KPIs interactively.',
  defaultCell: 'E2',
  workbook: {
    activeSheet: 'Metrics',
    sheets: {
      Metrics: {
        name: 'Metrics',
        columns: ['A', 'B', 'C', 'D', 'E'],
        rowCount: 7,
        cells: {
          A1: 'Session_ID',
          B1: 'Session_Sec',
          C1: 'Revenue',
          D1: 'COGS',
          E1: 'KPI_Check',
          A2: 'S-01',
          B2: '45',
          C2: '120',
          D2: '72',
          E2: '=AVERAGE(B2:B6)',
          A3: 'S-02',
          B3: '60',
          C3: '150',
          D3: '90',
          E3: '=MEDIAN(B2:B6)',
          A4: 'S-03',
          B4: '80',
          C4: '210',
          D4: '115',
          E4: '=IFERROR((SUM(C2:C6)-SUM(D2:D6))/SUM(C2:C6), 0)',
          A5: 'S-04',
          B5: '95',
          C5: '90',
          D5: '60',
          E5: '=MAX(B2:B6)-MIN(B2:B6)',
          A6: 'S-05 (Outlier)',
          B6: '950',
          C6: '0',
          D6: '0',
          E6: '=COUNTIF(B2:B6, ">200")',
          A7: 'Change B6 to 110',
          B7: 'to see Mean vs Median!',
          C7: '',
          D7: '',
          E7: '',
        },
      },
    },
  },
  presets: [
    {
      label: 'Mean (Outlier-Sensitive)',
      targetSheet: 'Metrics',
      targetCell: 'E2',
      formula: '=AVERAGE(B2:B6)',
      hint: 'Notice how 950 pulls Mean up to 246s.',
    },
    {
      label: 'Median (Outlier-Resistant)',
      targetSheet: 'Metrics',
      targetCell: 'E3',
      formula: '=MEDIAN(B2:B6)',
      hint: 'Median remains 80s despite the 950s outlier.',
    },
    {
      label: 'Gross Margin %',
      targetSheet: 'Metrics',
      targetCell: 'E4',
      formula: '=ROUND(((SUM(C2:C6)-SUM(D2:D6))/SUM(C2:C6))*100, 1)',
      hint: 'Computes overall Gross Margin % across all sessions.',
    },
    {
      label: 'Count Outliers > 200',
      targetSheet: 'Metrics',
      targetCell: 'E6',
      formula: '=COUNTIF(B2:B6, ">200")',
      hint: 'Counts sessions exceeding 200 seconds.',
    },
  ],
};

function getPresetForLesson(lessonId?: string): LessonWorkbookPreset {
  if (lessonId === 'les_m02_01' || lessonId === 'les_m02_04' || lessonId === 'les_m02_06') {
    return LOGIC_AGG_WORKBOOK;
  }
  if (lessonId?.startsWith('les_m05')) return STATS_KPI_WORKBOOK;
  return LOOKUP_WORKBOOK;
}

interface InteractiveSheetSandboxProps {
  lessonId?: string;
  injectedFormula?: { formula: string; timestamp: number } | null;
}

export function InteractiveSheetSandbox({
  lessonId,
  injectedFormula,
}: InteractiveSheetSandboxProps) {
  const basePreset = useMemo(() => getPresetForLesson(lessonId), [lessonId]);

  const mappedInjection = useMemo(() => {
    if (!injectedFormula) return null;
    const upper = injectedFormula.formula.toUpperCase();
    const targetCell =
      upper.includes('SUMIFS') || upper.includes('COUNTIFS')
        ? basePreset === LOGIC_AGG_WORKBOOK
          ? 'E6'
          : 'D6'
        : upper.includes('IFERROR')
          ? basePreset === LOOKUP_WORKBOOK
            ? 'E5'
            : basePreset.defaultCell
          : basePreset === LOOKUP_WORKBOOK
            ? 'D6'
            : basePreset.defaultCell;

    return {
      formula: injectedFormula.formula,
      targetCell,
      timestamp: injectedFormula.timestamp,
    };
  }, [injectedFormula, basePreset]);

  return (
    <ExcelSimulator
      id="excel-working-area"
      title={basePreset.title}
      subtitle={basePreset.subtitle}
      initialWorkbook={basePreset.workbook}
      defaultSelectedCell={basePreset.defaultCell}
      presets={basePreset.presets}
      injectedFormula={mappedInjection}
    />
  );
}
