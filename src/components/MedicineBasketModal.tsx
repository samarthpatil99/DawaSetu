import React, { useEffect, useMemo } from 'react';
import {
  X,
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  Sparkles,
  Building2,
  MapPin,
  ArrowRight,
} from 'lucide-react';
import {
  BasketItem,
  Medicine,
  Pharmacy,
  FamilyMember,
} from '../types';
import {
  compareBasketAcrossPharmacies,
  evaluateClinicalSafety,
  PharmacyBasketLine,
} from '../utils/clinicalSafetyAndBasket';

interface MedicineBasketModalProps {
  isOpen: boolean;
  onClose: () => void;
  basketItems: BasketItem[];
  medicines: Medicine[];
  cityPharmacies: Pharmacy[];
  familyMembers: FamilyMember[];
  activeFamilyMemberId: string;
  onSelectFamilyMember: (id: string) => void;
  onUpdateQuantity: (medicineId: string, quantity: number) => void;
  onRemoveItem: (medicineId: string) => void;
  onClearBasket: () => void;
  onReserveMultiItem: (pharmacy: Pharmacy, lines: PharmacyBasketLine[]) => void;
  selectedCity: string;
  selectedLocality: string;
}

export const MedicineBasketModal: React.FC<MedicineBasketModalProps> = ({
  isOpen,
  onClose,
  basketItems,
  medicines,
  cityPharmacies,
  familyMembers,
  activeFamilyMemberId,
  onSelectFamilyMember,
  onUpdateQuantity,
  onRemoveItem,
  onClearBasket,
  onReserveMultiItem,
  selectedCity,
  selectedLocality,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const resolvedItems = useMemo(() => {
    return basketItems
      .map((item) => {
        const med = medicines.find((m) => m.id === item.medicineId);
        return med ? { ...item, medicine: med } : null;
      })
      .filter(Boolean) as Array<{ medicineId: string; quantity: number; medicine: Medicine }>;
  }, [basketItems, medicines]);

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeFamilyMemberId) || null,
    [familyMembers, activeFamilyMemberId]
  );

  const safetyWarnings = useMemo(
    () =>
      evaluateClinicalSafety({
        candidateMedicines: resolvedItems.map((i) => i.medicine),
        allCatalogMedicines: medicines,
        familyMember: activeMember,
      }),
    [resolvedItems, medicines, activeMember]
  );

  const comparison = useMemo(
    () =>
      compareBasketAcrossPharmacies({
        basketItems,
        medicines,
        pharmacies: cityPharmacies,
      }),
    [basketItems, medicines, cityPharmacies]
  );

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Multi-Medicine Prescription Basket & Pharmacy Comparison"
        className="bg-white w-full max-w-2xl h-full flex flex-col shadow-2xl border-l border-slate-200 overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 className="font-bold text-base leading-tight">
                Prescription Inquiry Basket ({resolvedItems.length})
              </h2>
              <p className="text-[11px] text-slate-400">
                Compare single-store vs split-pharmacy counter pricing in {selectedLocality}, {selectedCity}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close basket drawer"
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6 bg-slate-50">
          {/* Patient Safety Selector Bar */}
          {familyMembers.length > 0 && (
            <div className="bg-white rounded-xl p-3.5 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-slate-700">
                <ShieldAlert className="w-4 h-4 text-emerald-700 shrink-0" />
                <span className="font-semibold">Clinical Safety Check For:</span>
              </div>
              <select
                value={activeFamilyMemberId}
                onChange={(e) => onSelectFamilyMember(e.target.value)}
                aria-label="Select family member for allergy and duplicate salt check"
                className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-500"
              >
                {familyMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.relation})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Clinical Safety Warnings */}
          {safetyWarnings.length > 0 && (
            <div className="space-y-2">
              {safetyWarnings.map((warn) => (
                <div
                  key={warn.id}
                  className={`rounded-xl p-3.5 border text-xs flex items-start gap-2.5 ${
                    warn.severity === 'critical'
                      ? 'bg-rose-50 border-rose-300 text-rose-950'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                  }`}
                >
                  <AlertTriangle
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      warn.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                    }`}
                  />
                  <div className="space-y-0.5">
                    <div className="font-bold">{warn.title}</div>
                    <p className="leading-relaxed">{warn.message}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {resolvedItems.length === 0 ? (
            <div className="bg-white rounded-xl p-10 border border-slate-200 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto" />
              <h3 className="font-bold text-slate-900 text-sm">
                Your medicine basket is empty
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                Add medicines from Search, Medicine Details, or your OCR Prescription to compare total counter prices across nearby licensed pharmacies and check for duplicate salts or allergies.
              </p>
            </div>
          ) : (
            <>
              {/* Basket Items List */}
              <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">
                    Queued Medicines ({resolvedItems.length})
                  </span>
                  <button
                    type="button"
                    onClick={onClearBasket}
                    className="text-rose-600 hover:text-rose-700 font-semibold"
                  >
                    Clear All
                  </button>
                </div>
                <div className="divide-y divide-slate-100">
                  {resolvedItems.map((item) => (
                    <div
                      key={item.medicineId}
                      className="p-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">
                          {item.medicine.brandName}
                        </div>
                        <div className="text-[11px] text-slate-500 truncate">
                          {item.medicine.genericSalt} · {item.medicine.packSize} · MRP ₹{item.medicine.mrp}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.medicineId, Math.max(1, item.quantity - 1))
                            }
                            aria-label={`Decrease quantity for ${item.medicine.brandName}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 font-mono font-bold text-slate-900">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuantity(item.medicineId, Math.min(10, item.quantity + 1))
                            }
                            aria-label={`Increase quantity for ${item.medicine.brandName}`}
                            className="p-1.5 text-slate-600 hover:text-slate-900"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.medicineId)}
                          aria-label={`Remove ${item.medicine.brandName}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Smart Split-Pharmacy Optimization Card (when recommended) */}
              {comparison.recommendedSplit && (
                <div className="bg-gradient-to-br from-teal-50 to-emerald-50 border border-teal-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-teal-900 uppercase tracking-wider">
                      <Sparkles className="w-4 h-4 text-teal-700" />
                      <span>Smart 2-Pharmacy Split Recommendation</span>
                    </div>
                    <span className="font-mono font-bold text-sm text-emerald-800">
                      ₹{comparison.recommendedSplit.totalSplitPrice} total
                    </span>
                  </div>
                  <p className="text-xs text-teal-900 leading-relaxed">
                    {comparison.recommendedSplit.reason}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {[
                      {
                        label: 'Stop 1',
                        pharmacy: comparison.recommendedSplit.primaryPharmacy,
                        items: comparison.recommendedSplit.primaryItems,
                      },
                      {
                        label: 'Stop 2',
                        pharmacy: comparison.recommendedSplit.secondaryPharmacy,
                        items: comparison.recommendedSplit.secondaryItems,
                      },
                    ].map((leg) => (
                      <div
                        key={leg.pharmacy.id}
                        className="bg-white rounded-lg p-3 border border-teal-100 space-y-2 flex flex-col justify-between"
                      >
                        <div className="space-y-1">
                          <div className="text-[10px] uppercase font-bold text-teal-700">
                            {leg.label} · {leg.pharmacy.distanceKm} km
                          </div>
                          <div className="font-bold text-slate-900 leading-snug">
                            {leg.pharmacy.name}
                          </div>
                          <ul className="space-y-1 pt-1 text-[11px] text-slate-600">
                            {leg.items.map((l) => (
                              <li key={l.medicine.id} className="flex justify-between">
                                <span className="truncate pr-2">
                                  {l.quantity}x {l.medicine.brandName}
                                </span>
                                <span className="font-mono font-semibold text-slate-900">
                                  ₹{l.lineTotal}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <button
                          type="button"
                          onClick={() => onReserveMultiItem(leg.pharmacy, leg.items)}
                          className="w-full py-1.5 bg-teal-700 hover:bg-teal-800 text-white font-semibold text-[11px] rounded-lg transition-colors"
                        >
                          Reserve {leg.items.length} Item{leg.items.length > 1 ? 's' : ''} Here
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Single-Store Comparison List */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-sm">
                    Single-Store Fulfillment Comparison ({selectedCity})
                  </h3>
                  <span className="text-[11px] text-slate-500">
                    Ranked by stock completeness & price
                  </span>
                </div>

                {comparison.singleStoreOptions.map((opt) => {
                  const inStockLines = opt.lines.filter((l) => l.inStock);
                  return (
                    <div
                      key={opt.pharmacy.id}
                      className="bg-white rounded-xl p-4 border border-slate-200 space-y-3 text-xs"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <Building2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <h4 className="font-bold text-slate-900 text-sm">
                              {opt.pharmacy.name}
                            </h4>
                          </div>
                          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
                            <MapPin className="w-3 h-3" />
                            <span>
                              {opt.pharmacy.locality} · {opt.pharmacy.distanceKm} km · DL: {opt.pharmacy.dlNumber}
                            </span>
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-[11px] ${
                              opt.isCompleteMatch
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : opt.matchedCount > 0
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {opt.isCompleteMatch && <CheckCircle2 className="w-3 h-3" />}
                            {opt.matchedCount}/{opt.totalRequestedCount} In Stock
                          </span>
                          {opt.matchedCount > 0 && (
                            <div className="font-mono font-bold text-base text-slate-900 mt-1">
                              ₹{opt.totalPrice}
                              {opt.savingsAmount > 0 && (
                                <span className="text-[10px] text-emerald-700 font-sans font-semibold ml-1.5">
                                  Save ₹{opt.savingsAmount}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="bg-slate-50 rounded-lg p-2.5 space-y-1 text-[11px]">
                        {opt.lines.map((line) => (
                          <div key={line.medicine.id} className="flex items-center justify-between">
                            <span className={line.inStock ? 'text-slate-800 font-medium' : 'text-slate-400 line-through'}>
                              {line.quantity}x {line.medicine.brandName}
                            </span>
                            {line.inStock ? (
                              <span className="font-mono text-slate-900 font-semibold">
                                ₹{line.lineTotal}
                              </span>
                            ) : (
                              <span className="text-rose-600 font-medium">Not in stock</span>
                            )}
                          </div>
                        ))}
                      </div>

                      {inStockLines.length > 0 && (
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => onReserveMultiItem(opt.pharmacy, inStockLines)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-lg inline-flex items-center gap-1.5 transition-colors shadow-xs"
                          >
                            <span>
                              Reserve {inStockLines.length} Available Item{inStockLines.length > 1 ? 's' : ''} (₹{opt.totalPrice})
                            </span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
