import React, { useMemo } from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Sparkles,
  Phone,
  MessageSquare,
  ShoppingBag,
  ShieldAlert,
} from 'lucide-react';
import { Medicine, Pharmacy, FamilyMember } from '../types';
import { evaluateClinicalSafety } from '../utils/clinicalSafetyAndBasket';

interface MedicineDetailViewProps {
  medicine: Medicine;
  medicines: Medicine[];
  pharmacies: Pharmacy[];
  familyMembers: FamilyMember[];
  activeFamilyMemberId: string;
  onSelectFamilyMember: (id: string) => void;
  onBack: () => void;
  onSelectMedicine: (med: Medicine) => void;
  onSelectPharmacy: (pharmacy: Pharmacy) => void;
  onAddToBasket: (medicineId: string) => void;
  onReservePickup: (pharmacy: Pharmacy, medicine: Medicine) => void;
  onOpenChat: (pharmacy: Pharmacy, medicine: Medicine) => void;
  onOpenCall: (pharmacy: Pharmacy) => void;
  selectedCity: string;
  selectedLocality: string;
}

export const MedicineDetailView: React.FC<MedicineDetailViewProps> = ({
  medicine,
  medicines,
  pharmacies,
  familyMembers,
  activeFamilyMemberId,
  onSelectFamilyMember,
  onBack,
  onSelectMedicine,
  onSelectPharmacy,
  onAddToBasket,
  onReservePickup,
  onOpenChat,
  onOpenCall,
  selectedCity,
  selectedLocality,
}) => {
  const genericAlternative = medicine.genericAlternativeId
    ? medicines.find((m) => m.id === medicine.genericAlternativeId)
    : null;

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeFamilyMemberId) || null,
    [familyMembers, activeFamilyMemberId]
  );

  const safetyWarnings = useMemo(
    () =>
      evaluateClinicalSafety({
        candidateMedicines: [medicine],
        allCatalogMedicines: medicines,
        familyMember: activeMember,
      }),
    [medicine, medicines, activeMember]
  );

  const stockingPharmacies = useMemo(() => {
    return pharmacies
      .map((ph) => ({
        ...ph,
        stockInfo: ph.stockInventory[medicine.id] || {
          confidence: 'awaiting_reply' as const,
          quantity: 0,
          price: medicine.mrp,
          lastUpdated: 'Inquire',
        },
      }))
      .sort((a, b) => {
        if (
          a.stockInfo.confidence === 'confirmed_stock' &&
          b.stockInfo.confidence !== 'confirmed_stock'
        )
          return -1;
        if (
          b.stockInfo.confidence === 'confirmed_stock' &&
          a.stockInfo.confidence !== 'confirmed_stock'
        )
          return 1;
        return a.distanceKm - b.distanceKm;
      });
  }, [pharmacies, medicine]);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Search Results</span>
        </button>

        {familyMembers.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <ShieldAlert className="w-4 h-4 text-emerald-700" />
            <span className="text-slate-500 font-medium">Family Safety Check:</span>
            <select
              value={activeFamilyMemberId}
              onChange={(e) => onSelectFamilyMember(e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800"
            >
              {familyMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.relation})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Proactive Family Allergy & Duplicate-Salt Alert Banner */}
      {safetyWarnings.length > 0 && (
        <div className="space-y-2">
          {safetyWarnings.map((warn) => (
            <div
              key={warn.id}
              className={`rounded-xl p-4 border text-xs flex items-start gap-3 ${
                warn.severity === 'critical'
                  ? 'bg-rose-50 border-rose-300 text-rose-950'
                  : 'bg-amber-50 border-amber-300 text-amber-950'
              }`}
            >
              <ShieldAlert
                className={`w-5 h-5 shrink-0 mt-0.5 ${
                  warn.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                }`}
              />
              <div className="space-y-0.5">
                <div className="font-bold text-sm">{warn.title}</div>
                <p className="leading-relaxed">{warn.message}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Medicine Card */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-md ${
                  medicine.scheduleType === 'Schedule H'
                    ? 'bg-amber-50 text-amber-900 border border-amber-200'
                    : medicine.scheduleType === 'Schedule H1'
                    ? 'bg-rose-50 text-rose-900 border border-rose-200'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {medicine.scheduleType}
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs font-medium text-slate-600">
                {medicine.category}
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs text-slate-500 font-mono">
                {medicine.packSize}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {medicine.brandName}
            </h1>

            <div className="text-sm text-slate-600 space-y-1">
              <p>
                Active Salt Composition:{' '}
                <strong className="text-slate-900">{medicine.genericSalt}</strong>
              </p>
              <p className="text-xs text-slate-500">
                Therapeutic Class: {medicine.therapeuticClass}
              </p>
              <p className="text-xs text-slate-500">
                Manufactured by: {medicine.manufacturer}
              </p>
            </div>
          </div>

          <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 text-right md:w-64 space-y-3 shrink-0">
            <div>
              <span className="text-xs text-slate-500 block">
                Avg Neighborhood Shelf Price
              </span>
              <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                ₹{medicine.averagePharmacyPrice}
              </div>
              <span className="text-xs text-slate-400">
                Maximum Retail Price (MRP): ₹{medicine.mrp}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-200 text-left space-y-2">
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>
                  Confirmed at{' '}
                  {
                    stockingPharmacies.filter(
                      (p) => p.stockInfo.confidence === 'confirmed_stock'
                    ).length
                  }{' '}
                  Chemists in {selectedCity}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onAddToBasket(medicine.id)}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Add to Multi-Medicine Basket</span>
              </button>
            </div>
          </div>
        </div>

        {/* Schedule & Statutory Warning Banner */}
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 text-xs ${
            medicine.prescriptionRequired
              ? 'bg-amber-50/80 border-amber-200 text-amber-900'
              : 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
          }`}
        >
          {medicine.prescriptionRequired ? (
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          ) : (
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          )}
          <div className="space-y-1">
            <span className="font-bold block">
              {medicine.prescriptionRequired
                ? 'Prescription Required Under Indian Drugs & Cosmetics Rules'
                : 'Over-The-Counter (OTC) Medicine'}
            </span>
            <p className="leading-relaxed">{medicine.cdscoNotice}</p>
          </div>
        </div>

        {/* Clinical Content */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          <div className="space-y-2">
            <h3 className="font-bold text-slate-900 text-sm">Primary Uses</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {medicine.uses.map((use, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-1.5 shrink-0" />
                  <span>{use}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-slate-900 text-sm">Potential Side Effects</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {medicine.sideEffects.map((effect, i) => (
                <li key={i} className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                  <span>{effect}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-slate-900 text-sm">Clinical Precautions</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {medicine.precautions}
            </p>
          </div>
        </div>
      </div>

      {/* Generic Substitute Recommendation */}
      {genericAlternative && (
        <div className="bg-gradient-to-r from-teal-50 to-emerald-50 border border-teal-200 rounded-2xl p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-800 uppercase tracking-wider mb-1">
                <Sparkles className="w-4 h-4 text-teal-700" />
                <span>Certified Jan Aushadhi (PMBJP) Generic Alternative</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Save with {genericAlternative.brandName}
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Identical active salt: <strong>{genericAlternative.genericSalt}</strong>
              </p>
            </div>

            <div className="bg-white p-4 rounded-xl border border-teal-200 text-right shrink-0">
              <span className="text-xs text-slate-400 block">Generic Price</span>
              <div className="font-mono text-xl font-bold text-emerald-700">
                ₹{genericAlternative.mrp}{' '}
                <span className="text-xs text-slate-400 font-normal line-through">
                  ₹{medicine.mrp}
                </span>
              </div>
              <span className="text-xs text-emerald-700 font-bold">
                Save ₹{medicine.mrp - genericAlternative.mrp} per pack
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-teal-200/70 text-xs">
            <span className="text-teal-900">
              Always consult your doctor before switching prescription medications.
            </span>
            <button
              type="button"
              onClick={() => onSelectMedicine(genericAlternative)}
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white font-semibold rounded-lg transition-colors"
            >
              Check Jan Aushadhi Availability
            </button>
          </div>
        </div>
      )}

      {/* Real-Time Stock Availability Across Local Pharmacies */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Pharmacies Stocking {medicine.brandName} in {selectedCity}
          </h2>
          <p className="text-xs text-slate-500">
            Sorted by confirmed stock and proximity to {selectedLocality}
          </p>
        </div>

        <div className="space-y-4">
          {stockingPharmacies.map((pharmacy) => {
            const stock = pharmacy.stockInfo;
            const isConfirmed = stock.confidence === 'confirmed_stock';
            const isOutOfStock = stock.confidence === 'out_of_stock';

            return (
              <div
                key={pharmacy.id}
                className="bg-white p-5 rounded-xl border border-slate-200 hover:border-slate-300 transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onSelectPharmacy(pharmacy)}
                        className="font-bold text-slate-900 text-base hover:text-emerald-700 text-left"
                      >
                        {pharmacy.name}
                      </button>
                      <span className="text-xs font-mono bg-slate-100 text-slate-700 px-2 py-0.5 rounded">
                        {pharmacy.type}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">
                        DL: {pharmacy.dlNumber}
                      </span>
                      <span>·</span>
                      <span className="text-emerald-700 font-medium flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> CDSCO
                        Verified
                      </span>
                      <span>·</span>
                      <span className="font-mono">{pharmacy.distanceKm} km away</span>
                    </div>

                    <p className="text-xs text-slate-600 pt-1">{pharmacy.address}</p>
                  </div>

                  <div className="text-right shrink-0">
                    {isConfirmed ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                        Confirmed: {stock.quantity} Units
                      </span>
                    ) : isOutOfStock ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold">
                        Out of Stock
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                        <Clock className="w-3.5 h-3.5 text-amber-600" />
                        Inquire with Pharmacist
                      </span>
                    )}
                    <div className="font-mono text-lg font-bold text-slate-900 mt-2">
                      ₹{stock.price}{' '}
                      <span className="text-xs font-normal text-slate-400 line-through">
                        MRP ₹{medicine.mrp}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
                  <div className="text-slate-500">
                    Pharmacist:{' '}
                    <strong className="text-slate-800">{pharmacy.pharmacistName}</strong>{' '}
                    · Avg reply ~{pharmacy.averageResponseMins}m
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenCall(pharmacy)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg flex items-center gap-1.5"
                    >
                      <Phone className="w-3.5 h-3.5 text-slate-600" />
                      <span>Call</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenChat(pharmacy, medicine)}
                      className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-lg flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
                      <span>Chat</span>
                    </button>

                    {!isOutOfStock && (
                      <button
                        type="button"
                        onClick={() => onReservePickup(pharmacy, medicine)}
                        className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg shadow-xs"
                      >
                        Reserve 4-Hour Pickup
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
