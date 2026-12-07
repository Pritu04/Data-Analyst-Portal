import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bold,
  CheckCircle2,
  Download,
  Eraser,
  FileSpreadsheet,
  Grid,
  Play,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  WorkbookData,
  colLetterToIndex,
  evaluateWorkbook,
  indexToColLetter,
} from '../lib/excelFormulaEngine';

export interface ExcelPreset {
  label: string;
  targetSheet?: string;
  targetCell: string;
  formula: string;
  hint?: string;
}

export interface CellFormat {
  bold?: boolean;
  textColor?: string;
  borderStyle?: 'none' | 'all' | 'bottom';
}

const TEXT_COLOR_OPTIONS: { label: string; value: string; swatchClass: string }[] = [
  { label: 'Default', value: '', swatchClass: 'bg-slate-800' },
  { label: 'Blue', value: '#1d4ed8', swatchClass: 'bg-blue-700' },
  { label: 'Green', value: '#047857', swatchClass: 'bg-emerald-700' },
  { label: 'Red', value: '#b91c1c', swatchClass: 'bg-red-700' },
  { label: 'Amber', value: '#b45309', swatchClass: 'bg-amber-700' },
];

export interface ExcelSimulatorProps {
  id?: string;
  title?: string;
  subtitle?: string;
  initialWorkbook?: WorkbookData;
  defaultSelectedCell?: string;
  presets?: ExcelPreset[];
  injectedFormula?: { formula: string; targetCell?: string; timestamp: number } | null;
  allowAddRowsAndCols?: boolean;
  allowClearWorkbook?: boolean;
  onWorkbookChange?: (workbook: WorkbookData) => void;
  className?: string;
}

export const DEFAULT_SIMULATOR_WORKBOOK: WorkbookData = {
  activeSheet: 'Sales',
  sheets: {
    Sales: {
      name: 'Sales',
      columns: ['A', 'B', 'C', 'D', 'E', 'F'],
      rowCount: 7,
      cells: {
        A1: 'Product_ID',
        B1: 'Region',
        C1: 'Units',
        D1: 'Revenue',
        E1: 'VLOOKUP_Cost',
        F1: 'Status_Check',
        A2: 'P-101',
        B2: 'West',
        C2: '4',
        D2: '480',
        E2: '=VLOOKUP(A2, Products!$A$2:$D$5, 3, FALSE)',
        F2: '=IF(D2>=500, "High", "Standard")',
        A3: 'P-102',
        B3: 'North',
        C3: '2',
        D3: '900',
        E3: '=VLOOKUP(A3, Products!$A$2:$D$5, 3, FALSE)',
        F3: '=IF(D3>=500, "High", "Standard")',
        A4: 'P-103',
        B4: 'West',
        C4: '3',
        D4: '450',
        E4: '=VLOOKUP(A4, Products!$A$2:$D$5, 3, FALSE)',
        F4: '=IF(D4>=500, "High", "Standard")',
        A5: 'P-104',
        B5: 'East',
        C5: '5',
        D5: '350',
        E5: '=VLOOKUP(A5, Products!$A$2:$D$5, 3, FALSE)',
        F5: '=IF(D5>=500, "High", "Standard")',
        A6: 'Total Revenue:',
        B6: '',
        C6: '=SUM(C2:C5)',
        D6: '=SUM(D2:D5)',
        E6: '',
        F6: '',
        A7: 'Avg Revenue:',
        B7: '',
        C7: '=AVERAGE(C2:C5)',
        D7: '=AVERAGE(D2:D5)',
        E7: '',
        F7: '',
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
        B5: 'USB-C Hub',
        C5: '45',
        D5: 'Accessories',
      },
    },
  },
};

export const DEFAULT_SIMULATOR_PRESETS: ExcelPreset[] = [
  {
    label: 'SUM(D2:D5)',
    targetSheet: 'Sales',
    targetCell: 'D6',
    formula: '=SUM(D2:D5)',
    hint: 'Sums Revenue across rows 2 to 5.',
  },
  {
    label: 'AVERAGE(D2:D5)',
    targetSheet: 'Sales',
    targetCell: 'D7',
    formula: '=AVERAGE(D2:D5)',
    hint: 'Calculates average Revenue per order row.',
  },
  {
    label: 'VLOOKUP Cost',
    targetSheet: 'Sales',
    targetCell: 'E2',
    formula: '=VLOOKUP(A2, Products!$A$2:$D$5, 3, FALSE)',
    hint: 'Matches Product_ID in A2 against Products table and returns column 3 (Unit_Cost).',
  },
  {
    label: 'SUMIF West',
    targetSheet: 'Sales',
    targetCell: 'D6',
    formula: '=SUMIF(B2:B5, "West", D2:D5)',
    hint: 'Sums Revenue only for rows where Region = "West".',
  },
];

export function cloneWorkbookData(wb: WorkbookData): WorkbookData {
  const sheets: WorkbookData['sheets'] = {};
  for (const [k, s] of Object.entries(wb.sheets)) {
    sheets[k] = {
      name: s.name,
      columns: [...s.columns],
      rowCount: s.rowCount,
      cells: { ...s.cells },
    };
  }
  return {
    activeSheet: wb.activeSheet,
    sheets,
  };
}

export function ExcelSimulator({
  id = 'excel-simulator',
  title = 'Excel Simulator',
  subtitle = 'Click any cell to edit data or enter formulas like =VLOOKUP(...), =SUM(...), =AVERAGE(...), or =SUMIFS(...).',
  initialWorkbook = DEFAULT_SIMULATOR_WORKBOOK,
  defaultSelectedCell,
  presets = DEFAULT_SIMULATOR_PRESETS,
  injectedFormula,
  allowAddRowsAndCols = true,
  allowClearWorkbook = true,
  onWorkbookChange,
  className = '',
}: ExcelSimulatorProps) {
  const initialCell = useMemo(() => {
    if (defaultSelectedCell) return defaultSelectedCell;
    const active = initialWorkbook.activeSheet;
    const sheet = initialWorkbook.sheets[active];
    return sheet?.cells['D2'] !== undefined ? 'D2' : 'A2';
  }, [defaultSelectedCell, initialWorkbook]);

  const [workbook, setWorkbook] = useState<WorkbookData>(() => cloneWorkbookData(initialWorkbook));
  const [selectedCell, setSelectedCell] = useState<string>(initialCell);
  const [formulaBarInput, setFormulaBarInput] = useState<string>(
    initialWorkbook.sheets[initialWorkbook.activeSheet]?.cells[initialCell] || ''
  );
  const [editingCell, setEditingCell] = useState<string | null>(null);
  const [inlineCellValue, setInlineCellValue] = useState<string>('');
  const [activeHint, setActiveHint] = useState<string>('');
  const [cellFormats, setCellFormats] = useState<Record<string, Record<string, CellFormat>>>({});

  // Reset when initialWorkbook reference changes (e.g. switching lessons)
  useEffect(() => {
    const cloned = cloneWorkbookData(initialWorkbook);
    setWorkbook(cloned);
    setSelectedCell(initialCell);
    setFormulaBarInput(cloned.sheets[cloned.activeSheet]?.cells[initialCell] || '');
    setEditingCell(null);
    setActiveHint('');
    setCellFormats({});
  }, [initialWorkbook, initialCell]);

  // Apply external formula injection
  useEffect(() => {
    if (!injectedFormula) return;
    const formula = injectedFormula.formula.trim();
    if (!formula) return;

    const primarySheetName = initialWorkbook.activeSheet;
    const targetCell = injectedFormula.targetCell || initialCell;

    setWorkbook((prev) => {
      const next = cloneWorkbookData(prev);
      next.activeSheet = primarySheetName;
      next.sheets[primarySheetName].cells[targetCell] = formula;
      onWorkbookChange?.(next);
      return next;
    });
    setSelectedCell(targetCell);
    setFormulaBarInput(formula);
    setEditingCell(null);
    setActiveHint(`Loaded formula into ${primarySheetName}!${targetCell} and recalculated.`);
  }, [injectedFormula, initialWorkbook.activeSheet, initialCell, onWorkbookChange]);

  const activeSheetObj = workbook.sheets[workbook.activeSheet];
  const { computed } = useMemo(() => evaluateWorkbook(workbook), [workbook]);
  const activeSheetComputed = computed[workbook.activeSheet] || {};
  const selectedEval = activeSheetComputed[selectedCell];

  const updateCell = (addr: string, newVal: string) => {
    setWorkbook((prev) => {
      const next = cloneWorkbookData(prev);
      next.sheets[next.activeSheet].cells[addr] = newVal;
      onWorkbookChange?.(next);
      return next;
    });
    if (addr === selectedCell) {
      setFormulaBarInput(newVal);
    }
  };

  const handleSelectCell = (addr: string) => {
    setSelectedCell(addr);
    setFormulaBarInput(activeSheetObj?.cells[addr] || '');
    setEditingCell(null);
  };

  const moveSelection = (dCol: number, dRow: number) => {
    if (!activeSheetObj) return;
    const match = selectedCell.match(/^([A-Z]+)(\d+)$/);
    if (!match) return;
    const colIdx = colLetterToIndex(match[1]);
    const rowNum = parseInt(match[2], 10);
    const nextColIdx = Math.max(0, Math.min(activeSheetObj.columns.length - 1, colIdx + dCol));
    const nextRow = Math.max(1, Math.min(activeSheetObj.rowCount, rowNum + dRow));
    const nextAddr = `${activeSheetObj.columns[nextColIdx]}${nextRow}`;
    handleSelectCell(nextAddr);
  };

  const handleRunFormulaBar = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    updateCell(selectedCell, formulaBarInput);
    setActiveHint('');
  };

  const handleApplyPreset = (preset: ExcelPreset) => {
    setWorkbook((prev) => {
      const next = cloneWorkbookData(prev);
      const targetSheet = preset.targetSheet && next.sheets[preset.targetSheet]
        ? preset.targetSheet
        : next.activeSheet;
      next.activeSheet = targetSheet;
      next.sheets[targetSheet].cells[preset.targetCell] = preset.formula;
      onWorkbookChange?.(next);
      return next;
    });
    setSelectedCell(preset.targetCell);
    setFormulaBarInput(preset.formula);
    setEditingCell(null);
    setActiveHint(preset.hint || '');
  };

  const handleAddRow = () => {
    setWorkbook((prev) => {
      const next = cloneWorkbookData(prev);
      next.sheets[next.activeSheet].rowCount += 1;
      onWorkbookChange?.(next);
      return next;
    });
  };

  const handleAddColumn = () => {
    setWorkbook((prev) => {
      const next = cloneWorkbookData(prev);
      const sheet = next.sheets[next.activeSheet];
      const nextLetter = indexToColLetter(sheet.columns.length);
      sheet.columns.push(nextLetter);
      onWorkbookChange?.(next);
      return next;
    });
  };

  const handleClearCell = () => {
    updateCell(selectedCell, '');
    setActiveHint(`Cleared ${workbook.activeSheet}!${selectedCell}.`);
  };

  const handleClearBlankGrid = () => {
    setWorkbook((prev) => {
      const next = cloneWorkbookData(prev);
      next.sheets[next.activeSheet].cells = {};
      onWorkbookChange?.(next);
      return next;
    });
    setCellFormats((prev) => ({
      ...prev,
      [workbook.activeSheet]: {},
    }));
    setSelectedCell('A1');
    setFormulaBarInput('');
    setEditingCell(null);
    setActiveHint(`Cleared all cells in ${workbook.activeSheet} for blank practice.`);
  };

  const handleReset = () => {
    const cloned = cloneWorkbookData(initialWorkbook);
    setWorkbook(cloned);
    setSelectedCell(initialCell);
    setFormulaBarInput(cloned.sheets[cloned.activeSheet]?.cells[initialCell] || '');
    setEditingCell(null);
    setCellFormats({});
    setActiveHint('Workbook restored to initial sample data.');
    onWorkbookChange?.(cloned);
  };

  const activeCellFormat: CellFormat =
    cellFormats[workbook.activeSheet]?.[selectedCell] || {};

  const updateSelectedCellFormat = (patch: Partial<CellFormat>) => {
    setCellFormats((prev) => {
      const sheetMap = prev[workbook.activeSheet] || {};
      const current = sheetMap[selectedCell] || {};
      return {
        ...prev,
        [workbook.activeSheet]: {
          ...sheetMap,
          [selectedCell]: { ...current, ...patch },
        },
      };
    });
  };

  const handleClearSelectedFormat = () => {
    setCellFormats((prev) => {
      const sheetMap = { ...(prev[workbook.activeSheet] || {}) };
      delete sheetMap[selectedCell];
      return {
        ...prev,
        [workbook.activeSheet]: sheetMap,
      };
    });
  };

  const handleExportCsv = () => {
    if (!activeSheetObj) return;
    const escapeCsvCell = (value: string): string => {
      if (/[",\n\r]/.test(value)) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    const lines: string[] = [];
    for (let r = 1; r <= activeSheetObj.rowCount; r++) {
      const rowValues = activeSheetObj.columns.map((col) => {
        const addr = `${col}${r}`;
        const evalRes = activeSheetComputed[addr];
        const raw = activeSheetObj.cells[addr] || '';
        const text = evalRes ? evalRes.display : raw;
        return escapeCsvCell(text);
      });
      lines.push(rowValues.join(','));
    }

    const csvContent = lines.join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const fileName = `${activeSheetObj.name.toLowerCase().replace(/[^a-z0-9_-]+/g, '_')}_export.csv`;
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setActiveHint(`Exported ${activeSheetObj.name} (${activeSheetObj.rowCount} rows) to ${fileName}.`);
  };

  if (!activeSheetObj) return null;

  const rowNumbers = Array.from({ length: activeSheetObj.rowCount }, (_, i) => i + 1);

  return (
    <section
      id={id}
      className={`bg-white border border-slate-200 rounded-xl overflow-hidden no-print ${className}`}
    >
      {/* Top Simulator Header */}
      <div className="px-5 py-4 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
            <span>{title}</span>
          </div>
          <p className="text-xs text-slate-600 mt-0.5">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {allowAddRowsAndCols && (
            <>
              <button
                type="button"
                onClick={handleAddRow}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Row
              </button>
              <button
                type="button"
                onClick={handleAddColumn}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                Col
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleClearCell}
            title="Clear selected cell"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <Eraser className="w-3.5 h-3.5" />
            Clear Cell
          </button>
          {allowClearWorkbook && (
            <button
              type="button"
              onClick={handleClearBlankGrid}
              title="Start with a blank grid on this sheet"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Blank Sheet
            </button>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            Export to CSV
          </button>
        </div>
      </div>

      {/* Data Formatting Toolbar */}
      <div className="px-5 py-2 border-b border-slate-200 bg-white flex flex-wrap items-center gap-3 text-xs">
        <span className="text-[11px] font-medium text-slate-500">
          Format {workbook.activeSheet}!{selectedCell}:
        </span>

        {/* Bold Toggle */}
        <button
          type="button"
          onClick={() => updateSelectedCellFormat({ bold: !activeCellFormat.bold })}
          aria-pressed={Boolean(activeCellFormat.bold)}
          title="Bold selected cell"
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border font-semibold transition-colors ${
            activeCellFormat.bold
              ? 'bg-blue-50 border-blue-300 text-blue-700'
              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Bold className="w-3.5 h-3.5" />
          Bold
        </button>

        {/* Text Color Swatches */}
        <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3">
          <span className="text-[11px] text-slate-500 mr-0.5">Text Color:</span>
          {TEXT_COLOR_OPTIONS.map((opt) => {
            const isActive = (activeCellFormat.textColor || '') === opt.value;
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => updateSelectedCellFormat({ textColor: opt.value })}
                aria-label={`Set text color to ${opt.label}`}
                title={`${opt.label} text color`}
                className={`w-5 h-5 rounded border flex items-center justify-center transition-all ${
                  isActive
                    ? 'border-blue-600 ring-2 ring-blue-200'
                    : 'border-slate-300 hover:border-slate-400'
                }`}
              >
                <span className={`w-3 h-3 rounded-xs ${opt.swatchClass}`} />
              </button>
            );
          })}
        </div>

        {/* Cell Border Options */}
        <div className="flex items-center gap-1 border-l border-slate-200 pl-3">
          <span className="text-[11px] text-slate-500 mr-1 inline-flex items-center gap-1">
            <Grid className="w-3 h-3" />
            Borders:
          </span>
          {(
            [
              { id: 'none', label: 'None' },
              { id: 'all', label: 'Box' },
              { id: 'bottom', label: 'Bottom Line' },
            ] as const
          ).map((b) => {
            const isActive = (activeCellFormat.borderStyle || 'none') === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => updateSelectedCellFormat({ borderStyle: b.id })}
                className={`px-2 py-1 rounded-md border text-[11px] font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>

        {(activeCellFormat.bold ||
          activeCellFormat.textColor ||
          (activeCellFormat.borderStyle && activeCellFormat.borderStyle !== 'none')) && (
          <button
            type="button"
            onClick={handleClearSelectedFormat}
            className="text-[11px] font-medium text-slate-500 hover:text-slate-800 ml-auto"
          >
            Clear Format
          </button>
        )}
      </div>

      {/* Quick Formula Presets */}
      {presets.length > 0 && (
        <div className="px-5 py-2.5 border-b border-slate-200 bg-white flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1 inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            Try Concept:
          </span>
          {presets.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleApplyPreset(preset)}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-blue-50 hover:text-blue-700 rounded-md transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}

      {/* Excel Formula Bar (fx) */}
      <form
        onSubmit={handleRunFormulaBar}
        className="px-5 py-3 border-b border-slate-200 bg-slate-50 flex flex-wrap sm:flex-nowrap items-center gap-2.5"
      >
        <div className="inline-flex items-center border border-slate-300 bg-white rounded-lg overflow-hidden shrink-0">
          <span className="px-2.5 py-1.5 text-xs font-mono font-semibold text-slate-700 bg-slate-100 border-r border-slate-300">
            {workbook.activeSheet}!{selectedCell}
          </span>
          <span className="px-2.5 py-1.5 text-xs font-mono font-semibold text-indigo-700 italic">
            fx
          </span>
        </div>

        <input
          type="text"
          value={formulaBarInput}
          onChange={(e) => setFormulaBarInput(e.target.value)}
          placeholder="Type value or formula, e.g. =VLOOKUP(A2, Products!$A$2:$D$5, 3, FALSE) or =SUM(D2:D5)"
          aria-label="Excel Formula Bar"
          className="flex-1 min-w-[220px] px-3 py-1.5 text-xs sm:text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
        />

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs sm:text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shrink-0"
        >
          <Play className="w-3.5 h-3.5" />
          Run Formula
        </button>
      </form>

      {/* Spreadsheet Grid */}
      <div
        className="overflow-x-auto bg-white focus:outline-none"
        tabIndex={0}
        onKeyDown={(e) => {
          if (editingCell) return;
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            moveSelection(1, 0);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            moveSelection(-1, 0);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            moveSelection(0, 1);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            moveSelection(0, -1);
          } else if (e.key === 'Enter' || e.key === 'F2') {
            e.preventDefault();
            setEditingCell(selectedCell);
            setInlineCellValue(activeSheetObj.cells[selectedCell] || '');
          } else if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            handleClearCell();
          }
        }}
      >
        <table className="w-full border-collapse text-xs font-mono">
          <thead>
            <tr className="bg-slate-100 text-slate-600">
              <th className="w-10 px-2 py-2 border-b border-r border-slate-200 text-center font-medium select-none">
                #
              </th>
              {activeSheetObj.columns.map((col) => (
                <th
                  key={col}
                  className="min-w-[130px] px-3 py-2 border-b border-r border-slate-200 text-center font-semibold select-none"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowNumbers.map((rowNum) => (
              <tr key={rowNum} className={rowNum === 1 ? 'bg-slate-50/90' : 'bg-white'}>
                <td className="px-2 py-2 border-b border-r border-slate-200 bg-slate-100/80 text-center text-slate-500 font-medium select-none tabular-nums">
                  {rowNum}
                </td>
                {activeSheetObj.columns.map((col) => {
                  const addr = `${col}${rowNum}`;
                  const raw = activeSheetObj.cells[addr] || '';
                  const isFormula = raw.trim().startsWith('=');
                  const evalRes = activeSheetComputed[addr];
                  const displayVal = evalRes ? evalRes.display : raw;
                  const isSelected = selectedCell === addr;
                  const isEditing = editingCell === addr;
                  const isError = evalRes?.isError;
                  const fmt = cellFormats[workbook.activeSheet]?.[addr];
                  const borderClasses =
                    fmt?.borderStyle === 'all'
                      ? 'outline outline-1 -outline-offset-1 outline-slate-700'
                      : fmt?.borderStyle === 'bottom'
                        ? 'border-b-2 border-b-slate-800'
                        : '';

                  return (
                    <td
                      key={addr}
                      onClick={() => handleSelectCell(addr)}
                      onDoubleClick={() => {
                        setSelectedCell(addr);
                        setEditingCell(addr);
                        setInlineCellValue(raw);
                      }}
                      title={
                        isFormula ? `Formula: ${raw}` : 'Click to select · Double-click to edit'
                      }
                      className={`px-3 py-2 border-b border-r border-slate-200 cursor-cell align-middle transition-colors ${borderClasses} ${
                        isSelected
                          ? 'ring-2 ring-inset ring-blue-600 bg-blue-50/50'
                          : isFormula
                            ? 'bg-emerald-50/25 hover:bg-slate-50'
                            : 'hover:bg-slate-50'
                      } ${rowNum === 1 ? 'font-sans font-semibold text-slate-800' : ''}`}
                    >
                      {isEditing ? (
                        <input
                          type="text"
                          autoFocus
                          value={inlineCellValue}
                          onChange={(e) => setInlineCellValue(e.target.value)}
                          onBlur={() => {
                            updateCell(addr, inlineCellValue);
                            setEditingCell(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              updateCell(addr, inlineCellValue);
                              setEditingCell(null);
                              moveSelection(0, 1);
                            } else if (e.key === 'Tab') {
                              e.preventDefault();
                              updateCell(addr, inlineCellValue);
                              setEditingCell(null);
                              moveSelection(e.shiftKey ? -1 : 1, 0);
                            } else if (e.key === 'Escape') {
                              setEditingCell(null);
                            }
                          }}
                          className="w-full bg-white px-1.5 py-0.5 text-xs font-mono border border-blue-500 rounded focus:outline-none"
                        />
                      ) : (
                        <div className="flex items-center justify-between gap-2 min-h-[18px]">
                          <span
                            style={
                              !isError && fmt?.textColor ? { color: fmt.textColor } : undefined
                            }
                            className={`truncate tabular-nums ${
                              fmt?.bold ? 'font-bold' : ''
                            } ${
                              isError
                                ? 'text-rose-700 font-semibold'
                                : isFormula && !fmt?.textColor
                                  ? 'text-emerald-900 font-medium'
                                  : !fmt?.textColor
                                    ? 'text-slate-800'
                                    : ''
                            }`}
                          >
                            {displayVal}
                          </span>
                          {isFormula && (
                            <span className="text-[10px] text-emerald-700/70 shrink-0 select-none">
                              fx
                            </span>
                          )}
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Sheet Tabs + Supported Functions Helper */}
      <div className="border-t border-slate-200 bg-slate-50/70 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {Object.keys(workbook.sheets).map((sheetName) => {
            const active = workbook.activeSheet === sheetName;
            return (
              <button
                key={sheetName}
                type="button"
                onClick={() => {
                  setWorkbook((prev) => ({ ...prev, activeSheet: sheetName }));
                  const fallbackCell = sheetName === workbook.activeSheet ? selectedCell : 'A2';
                  setSelectedCell(fallbackCell);
                  setFormulaBarInput(workbook.sheets[sheetName].cells[fallbackCell] || '');
                  setEditingCell(null);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors ${
                  active
                    ? 'bg-white border-slate-300 text-emerald-700 shadow-xs'
                    : 'bg-slate-100 border-transparent text-slate-600 hover:bg-slate-200'
                }`}
              >
                {sheetName}
              </button>
            );
          })}
        </div>

        <span className="text-[11px] text-slate-500">
          Supported: VLOOKUP · XLOOKUP · INDEX/MATCH · SUM · AVERAGE · MEDIAN · IF · IFS · IFERROR · SUMIFS · COUNTIFS
        </span>
      </div>

      {/* Live Formula Output & Evaluation Breakdown */}
      <div className="border-t border-slate-200 bg-white px-5 py-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {selectedEval?.isError ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            )}
            <span className="font-semibold text-slate-900">
              Cell {workbook.activeSheet}!{selectedCell} Result:
            </span>
            <span
              className={`font-mono font-bold px-2 py-0.5 rounded ${
                selectedEval?.isError
                  ? 'bg-rose-50 text-rose-700'
                  : 'bg-emerald-50 text-emerald-800'
              }`}
            >
              {selectedEval?.display === '' ? '(empty)' : selectedEval?.display}
            </span>
          </div>

          {activeSheetObj.cells[selectedCell]?.trim().startsWith('=') && (
            <span className="font-mono text-slate-500 truncate max-w-full">
              {activeSheetObj.cells[selectedCell]}
            </span>
          )}
        </div>

        {(selectedEval?.trace || activeHint) && (
          <p className="text-slate-600 mt-1.5 leading-relaxed">
            {selectedEval?.trace || activeHint}
          </p>
        )}
      </div>
    </section>
  );
}
