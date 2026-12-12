import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Award, CheckCircle2, Download, Edit3, Printer, ShieldAlert, X } from 'lucide-react';
import { downloadCertificateAsPdf } from '../lib/certificatePdf';
import type { Certificate } from '../types/portal';

interface CertificateSheetProps {
  certificate: Certificate;
  printableMode?: boolean;
  onClosePrintableMode?: () => void;
  onEditClick?: () => void;
  paperRef?: React.RefObject<HTMLDivElement | null>;
}

function CornerOrnament({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const rotationClass =
    position === 'tl'
      ? ''
      : position === 'tr'
      ? 'rotate-90'
      : position === 'br'
      ? 'rotate-180'
      : '-rotate-90';

  const placementClass =
    position === 'tl'
      ? 'top-3 left-3'
      : position === 'tr'
      ? 'top-3 right-3'
      : position === 'bl'
      ? 'bottom-3 left-3'
      : 'bottom-3 right-3';

  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={`w-9 h-9 sm:w-11 sm:h-11 absolute ${placementClass} ${rotationClass} text-[#b45309] pointer-events-none`}
      fill="none"
    >
      <path d="M4 34V8C4 5.79086 5.79086 4 8 4H34" stroke="currentColor" strokeWidth="2.5" />
      <path d="M10 28V12C10 10.8954 10.8954 10 12 10H28" stroke="currentColor" strokeWidth="1.25" />
      <circle cx="10" cy="10" r="2.2" fill="currentColor" />
    </svg>
  );
}

export function CertificateSheet({
  certificate,
  printableMode = false,
  onClosePrintableMode,
  onEditClick,
  paperRef,
}: CertificateSheetProps) {
  const internalRef = useRef<HTMLDivElement>(null);
  const activeRef = paperRef ?? internalRef;
  const [downloading, setDownloading] = useState(false);
  const [pdfError, setPdfError] = useState('');

  const isRevoked = certificate.status === 'Revoked';

  const handleDownloadPdf = async () => {
    if (!activeRef.current || downloading) return;
    setDownloading(true);
    setPdfError('');
    try {
      await downloadCertificateAsPdf(activeRef.current, certificate.certificateId);
    } catch (err) {
      setPdfError(err instanceof Error ? err.message : 'Unable to generate PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const documentNode = (
    <div
      ref={activeRef}
      className={`certificate-paper relative bg-[#fffefb] text-[#0f172a] mx-auto overflow-hidden select-none ${
        printableMode
          ? 'w-full max-w-[1040px] shadow-2xl print:shadow-none print:max-w-none'
          : 'w-full max-w-4xl shadow-lg print:shadow-none print:max-w-none'
      }`}
    >
      {/* Outer formal border */}
      <div className="border-[6px] border-[#0f172a] p-2 sm:p-2.5 bg-[#fffefb]">
        {/* Inner double-accent diploma frame */}
        <div
          className="relative border-2 border-[#d97706] p-6 sm:p-10 md:p-12"
          style={{
            background:
              'radial-gradient(circle at top, rgba(251, 191, 36, 0.08), rgba(255, 254, 251, 0) 55%)',
          }}
        >
          <div className="pointer-events-none absolute inset-2 border border-[#cbd5e1]" />

          <CornerOrnament position="tl" />
          <CornerOrnament position="tr" />
          <CornerOrnament position="bl" />
          <CornerOrnament position="br" />

          {/* Subtle center watermark */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-[0.04]"
          >
            <Award className="w-72 h-72 text-[#0f172a]" />
          </div>

          {isRevoked && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 flex items-center justify-center z-20"
            >
              <span className="border-4 border-[#dc2626] text-[#b91c1c] font-display text-4xl sm:text-5xl font-extrabold tracking-[0.25em] px-8 py-3 -rotate-12 bg-[#ffffff]">
                REVOKED
              </span>
            </div>
          )}

          {/* Header Band */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-6 pb-6 border-b border-[#e5c07b]">
            <div className="flex items-center gap-4">
              <img
                src="/src/assets/images/certificate_seal_emblem_1796636729379.jpg"
                alt="Official Academy Seal"
                referrerPolicy="no-referrer"
                className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-full border-2 border-[#d97706] shrink-0"
              />
              <div>
                <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.2em] text-[#b45309]">
                  {certificate.organizationName}
                </p>
                <h2 className="text-xl sm:text-3xl font-extrabold tracking-tight text-[#0f172a] font-display mt-1">
                  Certificate of Internship Completion
                </h2>
                <p className="text-xs text-[#64748b] mt-1">
                  Official Academic &amp; Applied Analytics Credential
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-md border border-[#e2e8f0] bg-[#ffffff] text-xs font-semibold">
              {isRevoked ? (
                <>
                  <ShieldAlert className="w-4 h-4 text-[#dc2626] shrink-0" />
                  <span className="text-[#b91c1c]">Status: Revoked</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[#059669] shrink-0" />
                  <span className="text-[#065f46]">Verified Credential</span>
                </>
              )}
            </div>
          </div>

          {/* Citation Body */}
          <div className="relative z-10 py-8 sm:py-10 text-center max-w-2xl mx-auto space-y-4">
            <p className="text-xs sm:text-sm uppercase tracking-[0.18em] text-[#64748b] font-medium">
              This is proudly presented to
            </p>
            <div className="inline-block border-b-2 border-[#d97706] pb-2 px-6">
              <div className="text-3xl sm:text-4xl md:text-[42px] font-bold text-[#020617] font-display tracking-tight">
                {certificate.studentName}
              </div>
            </div>
            <p className="text-sm sm:text-[15px] text-[#334155] leading-relaxed pt-2">
              for successfully fulfilling all curriculum milestones, practical assignments,
              timed technical assessments, and industry capstone deliverables of the{' '}
              <strong className="text-[#0f172a]">{certificate.duration}</strong>{' '}
              <strong className="text-[#0f172a]">{certificate.internshipTitle}</strong>,
              demonstrating job-ready proficiency across Excel, SQL, Python, Applied Statistics,
              Power BI, and Tableau.
            </p>
          </div>

          {/* Signatory, Metadata & QR Footer */}
          <div className="relative z-10 pt-6 border-t border-[#e5c07b] grid grid-cols-1 sm:grid-cols-3 gap-6 items-end">
            <div className="space-y-2.5 text-left">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#64748b]">
                  Completion Date
                </div>
                <div className="text-sm font-semibold text-[#0f172a] tabular-nums">
                  {certificate.completionDate}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#64748b]">
                  Credential ID
                </div>
                <div className="text-xs font-mono font-semibold text-[#0f172a]">
                  {certificate.certificateId}
                </div>
              </div>
            </div>

            <div className="text-center">
              <div className="font-display italic text-lg text-[#1e293b] px-2 pb-1 border-b border-[#94a3b8]">
                {certificate.authorizedSignatory}
              </div>
              <div className="text-[11px] uppercase tracking-wider text-[#64748b] mt-1.5">
                Authorized Signatory
              </div>
            </div>

            <div className="flex sm:justify-end">
              <div className="inline-flex flex-col items-center p-2.5 bg-[#ffffff] border border-[#e2e8f0] rounded-lg">
                <QRCodeSVG value={certificate.verificationUrl} size={82} />
                <span className="text-[10px] text-[#64748b] mt-1.5 font-mono">
                  Scan to Verify
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (!printableMode) {
    return documentNode;
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/95 overflow-y-auto flex flex-col print:static print:bg-white print:overflow-visible"
      role="dialog"
      aria-modal="true"
      aria-label="Printable Certificate PDF Preview"
    >
      {/* PDF Viewer Top Bar (Hidden when printing) */}
      <div className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 text-white no-print">
        <div className="flex items-center gap-3 min-w-0">
          <Award className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate">
              Printable Certificate View · {certificate.certificateId}
            </div>
            <div className="text-[11px] text-slate-400">
              {pdfError ? (
                <span className="text-rose-400">{pdfError}</span>
              ) : (
                'Formatted for A4 Landscape PDF export'
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onEditClick && (
            <button
              type="button"
              onClick={onEditClick}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-950 bg-amber-300 hover:bg-amber-200 rounded-lg transition-colors whitespace-nowrap"
            >
              <Edit3 className="w-4 h-4" />
              Edit Certificate
            </button>
          )}
          <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadPdf}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {downloading ? 'Generating PDF...' : 'Download as PDF'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print
          </button>
          {onClosePrintableMode && (
            <button
              type="button"
              onClick={onClosePrintableMode}
              className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
              Close Preview
            </button>
          )}
        </div>
      </div>

      {/* Centered Paper Canvas */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-8 md:p-10 print:p-0">
        {documentNode}
      </div>
    </div>
  );
}
