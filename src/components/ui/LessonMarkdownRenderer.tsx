import React, { useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={`b_${keyIdx++}`} className="font-semibold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={`c_${keyIdx++}`}
          className="px-1.5 py-0.5 mx-0.5 text-[12px] font-mono bg-slate-100 text-indigo-800 border border-slate-200 rounded"
        >
          {token.slice(1, -1)}
        </code>
      );
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }
  return parts;
}

function extractExcelFormulas(code: string): string[] {
  return code
    .split('\n')
    .map((line) => line.replace(/\s*\/\/.*$/, '').trim())
    .filter((line) => line.startsWith('='));
}

function CodeBlock({
  lang,
  code,
  onRunExcelFormula,
}: {
  lang: string;
  code: string;
  onRunExcelFormula?: (formula: string) => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const isExcel = lang.toLowerCase() === 'excel';
  const formulas = isExcel && onRunExcelFormula ? extractExcelFormulas(code) : [];

  return (
    <div className="my-5 rounded-xl overflow-hidden border border-slate-800 bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-800/80 border-b border-slate-700/70">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-300">
          {lang || 'snippet'}
        </span>
        <div className="flex items-center gap-3">
          {formulas.length > 0 && onRunExcelFormula && (
            <button
              type="button"
              onClick={() => onRunExcelFormula(formulas[0])}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 hover:text-emerald-200 transition-colors"
            >
              <Play className="w-3 h-3" />
              Run in Excel Sheet
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-300 hover:text-white transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copy
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="p-4 text-xs font-mono leading-relaxed overflow-x-auto text-slate-100">
        <code>{code}</code>
      </pre>

      {formulas.length > 1 && onRunExcelFormula && (
        <div className="px-4 py-2.5 bg-slate-950/60 border-t border-slate-800 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400">Test formula in sheet:</span>
          {formulas.map((f, idx) => {
            const fnMatch = f.match(/^=([A-Z0-9_]+)/i);
            const label = fnMatch ? `=${fnMatch[1]}(...)` : `Formula ${idx + 1}`;
            return (
              <button
                key={`${f}_${idx}`}
                type="button"
                onClick={() => onRunExcelFormula(f)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono font-medium text-emerald-200 bg-emerald-950/80 hover:bg-emerald-900 border border-emerald-800/70 rounded transition-colors"
              >
                <Play className="w-2.5 h-2.5" />
                {label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.startsWith('|')) return false;
  const cells = trimmed
    .split('|')
    .map((c) => c.trim())
    .filter(Boolean);
  return cells.length > 0 && cells.every((c) => /^:?-{2,}:?$/.test(c));
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/, '').replace(/\|$/, '');
  return stripped.split('|').map((cell) => cell.trim());
}

export function LessonMarkdownRenderer({
  content,
  onRunExcelFormula,
}: {
  content: string;
  onRunExcelFormula?: (formula: string) => void;
}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockKey = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <CodeBlock
          key={`blk_${blockKey++}`}
          lang={lang}
          code={codeLines.join('\n')}
          onRunExcelFormula={onRunExcelFormula}
        />
      );
      continue;
    }

    // Markdown table
    if (
      trimmed.startsWith('|') &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(trimmed);
      i += 2; // skip header and separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div
          key={`blk_${blockKey++}`}
          className="my-5 overflow-x-auto border border-slate-200 rounded-xl"
        >
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-slate-50 text-slate-800 border-b border-slate-200">
              <tr>
                {headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-slate-50/70">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-4 py-2.5 text-slate-700 align-top leading-relaxed">
                      {renderInline(row[cIdx] || '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Headings
    if (trimmed.startsWith('## ')) {
      blocks.push(
        <h3
          key={`blk_${blockKey++}`}
          className="text-base sm:text-lg font-bold text-slate-900 mt-7 mb-2.5 pb-2 border-b border-slate-200 first:mt-0"
        >
          {renderInline(trimmed.slice(3))}
        </h3>
      );
      i++;
      continue;
    }

    if (trimmed.startsWith('### ')) {
      blocks.push(
        <h4
          key={`blk_${blockKey++}`}
          className="text-sm sm:text-base font-semibold text-slate-900 mt-5 mb-2"
        >
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      i++;
      continue;
    }

    // Blockquote / Callout
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('> ')) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <div
          key={`blk_${blockKey++}`}
          className="my-5 p-4 rounded-xl bg-blue-50/60 border border-blue-200 text-xs sm:text-sm text-slate-800 leading-relaxed"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className={idx > 0 ? 'mt-1.5' : ''}>
              {renderInline(ql)}
            </p>
          ))}
        </div>
      );
      continue;
    }

    // Bulleted list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      blocks.push(
        <ul key={`blk_${blockKey++}`} className="my-3 space-y-2 text-sm sm:text-[15px] text-slate-700 list-disc pl-5">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      blocks.push(
        <ol key={`blk_${blockKey++}`} className="my-3 space-y-2 text-sm sm:text-[15px] text-slate-700 list-decimal pl-5">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph (collect consecutive non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('```') &&
      !lines[i].trim().startsWith('## ') &&
      !lines[i].trim().startsWith('### ') &&
      !lines[i].trim().startsWith('> ') &&
      !lines[i].trim().startsWith('|') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push(
      <p key={`blk_${blockKey++}`} className="my-3 text-sm sm:text-[15px] text-slate-700 leading-relaxed">
        {renderInline(paraLines.join(' '))}
      </p>
    );
  }

  return <div className="space-y-1 max-w-[75ch]">{blocks}</div>;
}
