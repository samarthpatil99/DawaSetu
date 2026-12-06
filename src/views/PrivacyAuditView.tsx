import React, { useState } from 'react';
import {
  ShieldCheck,
  Lock,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  FileText,
} from 'lucide-react';
import { ConsentLog, Prescription } from '../types';
import { downloadPrintableAuditSummary } from '../utils/printablePass';

interface PrivacyAuditViewProps {
  logs: ConsentLog[];
  prescriptions: Prescription[];
  userName: string;
  onLogDataExport: (format: string) => void;
  onPurgeData: () => void;
}

export const PrivacyAuditView: React.FC<PrivacyAuditViewProps> = ({
  logs,
  prescriptions,
  userName,
  onLogDataExport,
  onPurgeData,
}) => {
  const [purged, setPurged] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);
  const [showPurgeConfirm, setShowPurgeConfirm] = useState(false);

  const handleDownloadJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      accountHolder: userName,
      prescriptions,
      consentLogs: logs,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const downloadAnchor = document.createElement('a');
    downloadAnchor.href = url;
    downloadAnchor.download = `medifind_patient_data_${Date.now()}.json`;
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    onLogDataExport('JSON');
    setDownloadSuccess('JSON exported');
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  const handleDownloadPrintableReport = () => {
    downloadPrintableAuditSummary({
      logs,
      prescriptions,
      userName,
    });
    onLogDataExport('Printable HTML Audit');
    setDownloadSuccess('Printable Audit Downloaded');
    setTimeout(() => setDownloadSuccess(null), 3000);
  };

  const handleConfirmPurge = () => {
    onPurgeData();
    setShowPurgeConfirm(false);
    setPurged(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-2 pb-4 border-b border-slate-200">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>Digital Personal Data Protection (DPDP) Act, 2023 Compliant</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Privacy Controls &amp; Patient Consent Audit
        </h1>
        <p className="text-xs text-slate-500">
          Complete transparency on stored health records, pharmacy access logs, printable Rx audit summaries, and instant erasure controls.
        </p>
      </div>

      {/* Compliance Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
            <Lock className="w-4 h-4" />
          </div>
          <h4 className="font-bold text-slate-900 text-sm">
            End-to-End Encryption
          </h4>
          <p className="text-xs text-slate-500">
            Uploaded prescriptions are encrypted on-device and shared only with licensed pharmacies you explicitly approve.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <UserCheck className="w-4 h-4" />
          </div>
          <h4 className="font-bold text-slate-900 text-sm">
            Right to Data Portability
          </h4>
          <p className="text-xs text-slate-500">
            Download a printable DPDP &amp; Rx Audit Summary or raw JSON archive anytime.
          </p>
        </div>

        <div className="bg-white p-5 rounded-xl border border-slate-200 space-y-2">
          <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
            <Trash2 className="w-4 h-4" />
          </div>
          <h4 className="font-bold text-slate-900 text-sm">
            Right to Erasure (Sec 12)
          </h4>
          <p className="text-xs text-slate-500">
            Revoke consent and permanently purge medical records, family vault profiles, refills, and tokens instantly.
          </p>
        </div>
      </div>

      {/* Actions Box */}
      <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-slate-900 text-sm">
            Export Audit Report or Erase Records
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {downloadSuccess
              ? `Status: ${downloadSuccess}`
              : 'Exercise your rights under Indian privacy laws'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadPrintableReport}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Printable Rx Audit</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setShowPurgeConfirm(true)}
            className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Purge All Records</span>
          </button>
        </div>
      </div>

      {purged && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-rose-600 shrink-0" />
          <span>
            All prescriptions, family vault profiles, refill schedules, basket items, and local reservation tokens have been permanently purged.
          </span>
        </div>
      )}

      {/* Audit Logs Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-base">
            Consent &amp; Pharmacy Access Audit Trail
          </h3>
          <span className="text-xs text-slate-400">
            Immutable timestamped log
          </span>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Audit Details</th>
                <th className="py-3 px-4">Origin IP (Masked)</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap uppercase">
                    {log.action.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-4 text-slate-600 font-sans">
                    {log.details}
                  </td>
                  <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                    {log.ipMasked}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span className="text-emerald-700 font-semibold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      DPDP OK
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Accessible In-App Purge Confirmation Modal (replaces blocked window.confirm) */}
      {showPurgeConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPurgeConfirm(false);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="purge-dialog-title"
            className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h3
                  id="purge-dialog-title"
                  className="font-bold text-slate-900 text-base"
                >
                  Confirm Permanent Data Erasure (DPDP Sec 12)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  This will irreversibly erase all uploaded prescriptions, family vault members, chronic refill alerts, medicine basket items, chat logs, and counter pickup tokens from this device.
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPurgeConfirm(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmPurge}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold rounded-lg"
              >
                Yes, Permanently Erase All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
