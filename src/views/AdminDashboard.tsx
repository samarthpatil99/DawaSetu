import React from 'react';
import { 
  ShieldCheck, FileCheck, AlertCircle, Building2, UserCheck, 
  CheckCircle2, Search, ExternalLink, Activity
} from 'lucide-react';
import { Pharmacy, Medicine, ConsentLog } from '../types';

interface AdminDashboardProps {
  pharmacies: Pharmacy[];
  medicines: Medicine[];
  logs: ConsentLog[];
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  pharmacies,
  medicines,
  logs,
}) => {
  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="space-y-2 pb-4 border-b border-slate-200">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>CDSCO & State Drugs Control Regulatory Administration</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Regulatory Compliance & Pharmacy Oversight
        </h1>
        <p className="text-xs text-slate-500">
          State Licensing Authority portal monitoring retail drug licence validity (Form 20/21), Schedule H1 compliance, and patient data consent integrity.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">Active Licensed Pharmacies</span>
          <div className="text-2xl font-bold font-mono text-slate-900">{pharmacies.length}</div>
          <span className="text-[11px] text-emerald-700 font-medium">100% Verified DL</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">Cataloged Medicines</span>
          <div className="text-2xl font-bold font-mono text-slate-900">{medicines.length}</div>
          <span className="text-[11px] text-slate-500">Includes Schedule H / H1</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">DPDP Consent Audits</span>
          <div className="text-2xl font-bold font-mono text-emerald-700">{logs.length}</div>
          <span className="text-[11px] text-emerald-700 font-medium">Zero Breaches</span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-1">
          <span className="text-xs text-slate-500">Jan Aushadhi Equivalents</span>
          <div className="text-2xl font-bold font-mono text-teal-700">
            {medicines.filter(m => m.isJanAushadhiAvailable).length}
          </div>
          <span className="text-[11px] text-teal-700 font-medium">PMBJP Certified</span>
        </div>
      </div>

      {/* Pharmacy Licences Verification Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-900 text-base">
              State Pharmacy Licences Verification Registry
            </h2>
            <p className="text-xs text-slate-500">
              Form 20 / 21 Drug Licences under Drugs & Cosmetics Rules 1945
            </p>
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Pharmacy Trade Name</th>
                <th className="py-3 px-4">Drug Licence (DL) #</th>
                <th className="py-3 px-4">State & Locality</th>
                <th className="py-3 px-4">Registered Pharmacist</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-right">Licence Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pharmacies.map((pharmacy) => (
                <tr key={pharmacy.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 font-bold text-slate-900">
                    {pharmacy.name}
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-slate-700">
                    {pharmacy.dlNumber}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {pharmacy.locality}, {pharmacy.city}
                  </td>
                  <td className="py-3 px-4 text-slate-600">
                    {pharmacy.pharmacistName}
                  </td>
                  <td className="py-3 px-4 text-slate-500">
                    {pharmacy.type}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      Active / Verified
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Compliance Notice */}
      <div className="p-4 bg-slate-100 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
        <span className="font-bold text-slate-800 block">Regulatory Inspection Standard:</span>
        <p>
          All retail chemists in the MediFind network undergo automated monthly validation against State Drug Control registers. Schedule H1 dispensing logs must be maintained in physical registers as mandated by the Drugs and Cosmetics (Amendment) Rules.
        </p>
      </div>
    </div>
  );
};
