import React, { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  FileText,
  Printer,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { verifyCertificateById } from '../lib/portalService';
import { Certificate } from '../types/portal';
import { CertificateSheet } from './CertificateSheet';
import { StatusTag } from './ui/PortalPrimitives';

interface CertificateVerificationViewProps {
  initialCertId?: string;
  onBack?: () => void;
}

export function CertificateVerificationView({
  initialCertId = '',
  onBack,
}: CertificateVerificationViewProps) {
  const [certInput, setCertInput] = useState(initialCertId);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [certificate, setCertificate] = useState<Certificate | null>(null);
  const [printableOpen, setPrintableOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleLookup = async (idToVerify: string) => {
    const trimmed = idToVerify.trim();
    if (!trimmed) {
      setErrorMsg('Enter a valid Certificate ID (e.g., CERT-DA-2026-1001).');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setSearched(true);
    try {
      const found = await verifyCertificateById(trimmed);
      setCertificate(found);
    } catch {
      setErrorMsg('Unable to verify certificate at this time.');
      setCertificate(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCertId) {
      handleLookup(initialCertId);
    }
  }, [initialCertId]);

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 print:bg-white print:p-0">
      <div className="max-w-3xl mx-auto print:max-w-none">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="no-print inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Portal Sign In
          </button>
        )}

        <div className="no-print bg-white border border-slate-200 rounded-xl p-6 sm:p-8 mb-6">
          <div className="flex items-center gap-3 mb-2">
            <Award className="w-6 h-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-slate-900">
              Internship Certificate Verification
            </h1>
          </div>
          <p className="text-sm text-slate-600 mb-6">
            Enter a Data Analyst Internship Portal certificate ID or scan the certificate QR code
            to verify authenticity and graduation status.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLookup(certInput);
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={certInput}
                onChange={(e) => setCertInput(e.target.value)}
                placeholder="Enter Certificate ID (e.g. CERT-DA-2026-0001)"
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-600 font-mono"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {loading ? 'Verifying...' : 'Verify Credential'}
            </button>
          </form>

          {errorMsg && (
            <p className="mt-3 text-sm text-rose-600">{errorMsg}</p>
          )}
        </div>

        {searched && !loading && !certificate && !errorMsg && (
          <div className="bg-white border border-rose-200 rounded-xl p-8 text-center">
            <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto mb-3" />
            <h2 className="text-lg font-semibold text-slate-900 mb-1">
              No Matching Certificate Found
            </h2>
            <p className="text-sm text-slate-600">
              The Certificate ID <span className="font-mono font-medium">{certInput}</span> could not
              be verified in our official registry.
            </p>
          </div>
        )}

        {certificate && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 no-print">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
              <div>
                <p className="text-xs font-medium text-slate-500 mb-1">
                  Official Verification Record
                </p>
                <h2 className="text-xl font-bold text-slate-900">
                  {certificate.studentName}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusTag status={certificate.status} />
                <button
                  type="button"
                  onClick={() => setPrintableOpen(true)}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-600" />
                  Printable View
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPrintableOpen(true);
                    setTimeout(() => window.print(), 120);
                  }}
                  className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Certificate
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
              <div className="md:col-span-2 space-y-4">
                <div>
                  <span className="text-xs text-slate-500 block">Internship Program</span>
                  <span className="text-sm font-semibold text-slate-900">
                    {certificate.internshipTitle}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs text-slate-500 block">Certificate ID</span>
                    <span className="text-sm font-mono font-medium text-slate-900">
                      {certificate.certificateId}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Completion Date</span>
                    <span className="text-sm font-medium text-slate-900 tabular-nums">
                      {certificate.completionDate}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-xs text-slate-500 block">Duration</span>
                    <span className="text-sm font-medium text-slate-900">
                      {certificate.duration}
                    </span>
                  </div>
                  <div>
                    <span className="text-xs text-slate-500 block">Issuing Organization</span>
                    <span className="text-sm font-medium text-slate-900">
                      {certificate.organizationName}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Authorized Signatory</span>
                  <span className="text-sm font-medium text-slate-900">
                    {certificate.authorizedSignatory}
                  </span>
                </div>
                {certificate.status === 'Issued' && (
                  <div className="flex items-center gap-2 text-sm text-emerald-700 pt-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Verified authentic credential issued by {certificate.organizationName}.</span>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-center justify-center p-4 bg-slate-50 border border-slate-200 rounded-lg">
                <img
                  src="/src/assets/images/certificate_seal_emblem_1796636729379.jpg"
                  alt="Official Academy Seal"
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-md object-cover mb-3 border border-slate-200"
                />
                <QRCodeSVG value={certificate.verificationUrl} size={112} />
                <span className="text-xs text-slate-500 mt-2 text-center">
                  Scan to verify URL
                </span>
              </div>
            </div>
          </div>
        )}

        {certificate && printableOpen && (
          <CertificateSheet
            certificate={certificate}
            printableMode
            onClosePrintableMode={() => setPrintableOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
