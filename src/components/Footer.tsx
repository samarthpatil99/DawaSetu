import React from 'react';
import { ShieldCheck, Lock, AlertTriangle, Phone, ExternalLink } from 'lucide-react';

interface FooterProps {
  onNavigate: (tab: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-slate-900 text-slate-400 text-xs border-t border-slate-800 mt-16 pt-12 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Important Statutory Disclaimer Box */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-5 mb-10 text-slate-300">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p className="font-semibold text-slate-100 text-sm">
                Mandatory Indian Healthcare & Pharmacy Statutory Disclaimer
              </p>
              <p className="text-slate-400 leading-relaxed text-xs">
                <strong className="text-slate-200">MediFind India</strong> is an independent digital discovery and stock-checking utility connecting patients with verified, licensed local retail chemists. MediFind India does not sell, dispense, distribute, package, or prescribe scheduled pharmaceuticals. In compliance with the <span className="text-slate-200 font-medium">Drugs and Cosmetics Act, 1940 and Rules 1945</span>, Schedule H, Schedule H1, and Schedule X medicines strictly require verification of an original prescription by a registered pharmacist upon counter collection or delivery. Always consult a Registered Medical Practitioner (RMP) before initiating or modifying any medical treatment.
              </p>
            </div>
          </div>
        </div>

        {/* 4-Column Footer grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-10 pb-10 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">
                +
              </div>
              <span className="text-white font-bold text-base tracking-tight">MediFind India</span>
            </div>
            <p className="text-slate-400 text-xs leading-relaxed mb-4">
              Real-time medicine availability search across verified neighborhood chemist stores in Bengaluru, Mumbai, Delhi NCR, Hyderabad, Pune & Chennai.
            </p>
            <div className="flex items-center gap-2 text-[11px] text-emerald-400">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>100% CDSCO Licensed Partner Chemists</span>
            </div>
          </div>

          <div>
            <h4 className="text-slate-200 font-semibold text-xs uppercase tracking-wider mb-3">
              Patient Services
            </h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => onNavigate('search')} className="hover:text-white transition-colors text-left">
                  Find Medicine in Neighborhood
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('prescription')} className="hover:text-white transition-colors text-left">
                  Upload Prescription & OCR Scan
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('vault')} className="hover:text-white transition-colors text-left">
                  Family Health Vault & Chronic Refills
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('reservations')} className="hover:text-white transition-colors text-left">
                  Track 4-Hour Counter Reservations
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('privacy')} className="hover:text-white transition-colors text-left">
                  DPDP Act 2023 Consent & Data Erase
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-200 font-semibold text-xs uppercase tracking-wider mb-3">
              Chemist & Regulator Portal
            </h4>
            <ul className="space-y-2">
              <li>
                <button onClick={() => onNavigate('partner')} className="hover:text-white transition-colors text-left">
                  Retail Chemist Live Stock Portal
                </button>
              </li>
              <li>
                <button onClick={() => onNavigate('admin')} className="hover:text-white transition-colors text-left">
                  Drug Inspector & Licence Verification
                </button>
              </li>
              <li>
                <span className="text-slate-500">Jan Aushadhi Scheme Integration (PMBJP)</span>
              </li>
              <li>
                <span className="text-slate-500">Schedule H1 Register Compliance</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-slate-200 font-semibold text-xs uppercase tracking-wider mb-3">
              24x7 Emergency Helplines
            </h4>
            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <Phone className="w-3.5 h-3.5 text-rose-400" />
                <span>National Emergency: <strong className="text-white font-mono">112</strong></span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Phone className="w-3.5 h-3.5 text-rose-400" />
                <span>National Ambulance: <strong className="text-white font-mono">108</strong></span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>Health Information Helpline: <strong className="text-white font-mono">1075</strong></span>
              </div>
              <div className="pt-2 text-[11px] text-slate-500 flex items-center gap-1.5">
                <Lock className="w-3 h-3 text-slate-400" />
                <span>256-Bit Encrypted Patient Data</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom copyright and legal line */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <p>© {new Date().getFullYear()} MediFind India Technologies Pvt. Ltd. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <button onClick={() => onNavigate('privacy')} className="hover:text-slate-300 transition-colors">
              Privacy & Consent Controls
            </button>
            <span>·</span>
            <span>Terms of Pharmacy Discovery</span>
            <span>·</span>
            <span>CDSCO Notification Compliance</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
