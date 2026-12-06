import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  AlertTriangle,
  Download,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import {
  Pharmacy,
  Medicine,
  PickupReservation,
  UserProfile,
  FamilyMember,
} from '../types';
import {
  evaluateClinicalSafety,
  PharmacyBasketLine,
} from '../utils/clinicalSafetyAndBasket';
import { QrCodeMatrix } from '../components/QrCodeMatrix';
import { downloadPickupTokenPass } from '../utils/printablePass';

interface PickupReservationModalProps {
  pharmacy: Pharmacy;
  medicine?: Medicine | null;
  multiItems?: PharmacyBasketLine[];
  allMedicines: Medicine[];
  familyMembers: FamilyMember[];
  activeFamilyMemberId: string;
  user: UserProfile;
  isOpen: boolean;
  onClose: () => void;
  onConfirmReservation: (reservation: PickupReservation) => void;
  onViewReservations: () => void;
}

export const PickupReservationModal: React.FC<PickupReservationModalProps> = ({
  pharmacy,
  medicine,
  multiItems,
  allMedicines,
  familyMembers,
  activeFamilyMemberId,
  user,
  isOpen,
  onClose,
  onConfirmReservation,
  onViewReservations,
}) => {
  // All hooks declared unconditionally before any early return (fixes React Rules of Hooks bug)
  const [quantity, setQuantity] = useState(1);
  const [patientName, setPatientName] = useState(user.name);
  const [patientPhone, setPatientPhone] = useState(user.phone);
  const [createdReservation, setCreatedReservation] =
    useState<PickupReservation | null>(null);

  const isMultiMode = Boolean(multiItems && multiItems.length > 0);

  // Reset transient modal state whenever modal opens or target medicine/pharmacy changes
  useEffect(() => {
    if (isOpen) {
      setQuantity(1);
      setPatientName(user.name);
      setPatientPhone(user.phone);
      setCreatedReservation(null);
    }
  }, [isOpen, pharmacy.id, medicine?.id, isMultiMode, user.name, user.phone]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeFamilyMemberId) || null,
    [familyMembers, activeFamilyMemberId]
  );

  const candidateMedicines = useMemo(() => {
    if (isMultiMode && multiItems) {
      return multiItems.map((l) => l.medicine);
    }
    return medicine ? [medicine] : [];
  }, [isMultiMode, multiItems, medicine]);

  const safetyWarnings = useMemo(
    () =>
      evaluateClinicalSafety({
        candidateMedicines,
        allCatalogMedicines: allMedicines,
        familyMember: activeMember,
      }),
    [candidateMedicines, allMedicines, activeMember]
  );

  if (!isOpen || (!isMultiMode && !medicine)) return null;

  const singleStockEntry = medicine ? pharmacy.stockInventory[medicine.id] : undefined;
  const maxSingleQty = singleStockEntry?.quantity
    ? Math.max(1, Math.min(5, singleStockEntry.quantity))
    : 5;
  const pricePerUnit = medicine
    ? singleStockEntry?.price || medicine.averagePharmacyPrice
    : 0;

  const totalAmount =
    isMultiMode && multiItems
      ? multiItems.reduce((sum, l) => sum + l.lineTotal, 0)
      : pricePerUnit * quantity;

  const requiresPrescription = candidateMedicines.some((m) => m.prescriptionRequired);

  const handleCreateReservation = (e: React.FormEvent) => {
    e.preventDefault();
    const tokenNumber = 'MF-RES-' + Math.floor(1000 + Math.random() * 9000);
    const items =
      isMultiMode && multiItems
        ? multiItems.map((l) => ({
            medicineId: l.medicine.id,
            medicineName: `${l.medicine.brandName} (${l.medicine.packSize})`,
            packSize: l.medicine.packSize,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
          }))
        : medicine
        ? [
            {
              medicineId: medicine.id,
              medicineName: `${medicine.brandName} (${medicine.packSize})`,
              packSize: medicine.packSize,
              quantity,
              unitPrice: pricePerUnit,
            },
          ]
        : [];

    const holdUntilStr = new Date(Date.now() + 4 * 3600 * 1000).toLocaleTimeString(
      [],
      { hour: '2-digit', minute: '2-digit' }
    );

    const reservation: PickupReservation = {
      id: `res-${Date.now()}`,
      reservationNumber: tokenNumber,
      pharmacyId: pharmacy.id,
      pharmacyName: pharmacy.name,
      pharmacyAddress: pharmacy.address,
      pharmacyPhone: pharmacy.phone,
      pharmacyDlNumber: pharmacy.dlNumber,
      items,
      totalAmount,
      reservedAt:
        new Date().toLocaleDateString('en-IN') +
        ' ' +
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      expiresAt: `Held until ${holdUntilStr} (4-Hour Counter Hold)`,
      status: 'ready_for_pickup',
      qrToken: `MF-${tokenNumber}-${pharmacy.id.substring(0, 6).toUpperCase()}`,
      customerName: patientName.trim() || user.name,
      customerPhone: patientPhone.trim() || user.phone,
      prescriptionRequired: requiresPrescription,
    };

    setCreatedReservation(reservation);
    onConfirmReservation(reservation);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Counter pickup reservation"
        className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reservation modal"
          className="absolute right-4 top-4 text-slate-400 hover:text-slate-700 p-1"
        >
          <X className="w-5 h-5" />
        </button>

        {!createdReservation ? (
          <form onSubmit={handleCreateReservation} className="space-y-5">
            <div>
              <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                Guaranteed 4-Hour Counter Hold
              </span>
              <h2 className="text-xl font-bold text-slate-900 mt-2">
                {isMultiMode
                  ? `Reserve ${multiItems!.length} Medicines for Counter Pickup`
                  : 'Reserve Medicine for Counter Pickup'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                The pharmacy will set your order aside for 4 hours. Pay standard shelf price directly at the counter.
              </p>
            </div>

            {/* Clinical Safety Warnings if any */}
            {safetyWarnings.length > 0 && (
              <div className="space-y-2">
                {safetyWarnings.map((warn) => (
                  <div
                    key={warn.id}
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                      warn.severity === 'critical'
                        ? 'bg-rose-50 border-rose-300 text-rose-950'
                        : 'bg-amber-50 border-amber-300 text-amber-950'
                    }`}
                  >
                    <ShieldAlert
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        warn.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'
                      }`}
                    />
                    <div>
                      <strong className="block">{warn.title}</strong>
                      <p className="leading-relaxed mt-0.5">{warn.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Chemist & Medicine Summary */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-slate-400 block">Dispensing Chemist</span>
                  <span className="font-bold text-slate-900 text-sm">
                    {pharmacy.name}
                  </span>
                  <p className="text-slate-500 mt-0.5">{pharmacy.address}</p>
                </div>
                <span className="font-mono text-slate-600 bg-white px-2 py-1 rounded border border-slate-200 shrink-0">
                  DL: {pharmacy.dlNumber}
                </span>
              </div>

              {isMultiMode && multiItems ? (
                <div className="pt-2 border-t border-slate-200 space-y-1.5">
                  {multiItems.map((line) => (
                    <div
                      key={line.medicine.id}
                      className="flex items-center justify-between"
                    >
                      <div>
                        <span className="font-bold text-slate-900">
                          {line.quantity}x {line.medicine.brandName}
                        </span>
                        <span className="text-slate-500 block text-[11px]">
                          {line.medicine.packSize} · ₹{line.unitPrice}/pack
                        </span>
                      </div>
                      <span className="font-mono font-bold text-slate-900">
                        ₹{line.lineTotal}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-slate-900 text-sm">
                    <span>Total Payable at Store</span>
                    <span className="font-mono text-emerald-700">₹{totalAmount}</span>
                  </div>
                </div>
              ) : (
                medicine && (
                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 text-sm">
                        {medicine.brandName}
                      </span>
                      <span className="text-slate-500 block text-[11px]">
                        {medicine.genericSalt} · {medicine.packSize}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        ₹{pricePerUnit}
                      </span>
                      <span className="text-[11px] text-slate-400 block line-through">
                        MRP ₹{medicine.mrp}
                      </span>
                    </div>
                  </div>
                )
              )}
            </div>

            {/* Quantity Stepper (Single-item mode) */}
            {!isMultiMode && (
              <div className="space-y-1.5 text-xs">
                <label className="font-semibold text-slate-700 block">
                  Quantity (Packs · Max {maxSingleQty} per hold)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    className="w-8 h-8 rounded-lg border border-slate-300 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100"
                  >
                    -
                  </button>
                  <span className="font-mono font-bold text-base text-slate-900 w-8 text-center">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity(Math.min(maxSingleQty, quantity + 1))}
                    className="w-8 h-8 rounded-lg border border-slate-300 flex items-center justify-center font-bold text-slate-700 hover:bg-slate-100"
                  >
                    +
                  </button>
                  <span className="text-slate-500 ml-2">
                    Total Payable at Store:{' '}
                    <strong className="font-mono text-slate-900">₹{totalAmount}</strong>
                  </span>
                </div>
              </div>
            )}

            {/* Patient Credentials */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Patient / Pickup Name
                </label>
                <input
                  type="text"
                  required
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Contact Mobile Number
                </label>
                <input
                  type="text"
                  required
                  value={patientPhone}
                  onChange={(e) => setPatientPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-mono"
                />
              </div>
            </div>

            {/* Statutory Prescription Alert */}
            {requiresPrescription && (
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  <strong>Prescription Mandate:</strong> Includes Schedule H / H1 medicine(s). The registered pharmacist will inspect your original doctor&apos;s prescription before dispensing.
                </p>
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs sm:text-sm rounded-lg transition-colors shadow-xs"
            >
              Generate 4-Hour Pickup Token (₹{totalAmount})
            </button>
          </form>
        ) : (
          /* Confirmation Screen with Deterministic SVG QR Pass & Download */
          <div className="text-center space-y-5 py-2">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <div>
              <span className="text-xs text-slate-400">Reservation Confirmed</span>
              <h3 className="text-xl font-bold text-slate-900">
                Token #{createdReservation.reservationNumber}
              </h3>
              <p className="text-xs text-emerald-700 font-medium mt-0.5">
                {createdReservation.expiresAt}
              </p>
            </div>

            {/* Deterministic SVG QR Code Box */}
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl max-w-xs mx-auto space-y-2">
              <div className="w-36 h-36 bg-white border border-slate-300 rounded-lg mx-auto flex flex-col items-center justify-center p-2 shadow-xs">
                <QrCodeMatrix token={createdReservation.qrToken} size={112} />
                <span className="font-mono text-[9px] text-slate-500 mt-1">
                  {createdReservation.qrToken}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Show this QR pass at {pharmacy.name} counter
              </p>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg text-xs text-slate-600 text-left space-y-1">
              <div className="flex justify-between">
                <span>Items Reserved:</span>
                <strong className="text-slate-900">
                  {createdReservation.items.length} item{createdReservation.items.length > 1 ? 's' : ''}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Total Amount to Pay at Store:</span>
                <strong className="text-slate-900 font-mono">
                  ₹{createdReservation.totalAmount}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Chemist Contact:</span>
                <span className="font-mono text-slate-900">{pharmacy.phone}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => downloadPickupTokenPass(createdReservation)}
                className="w-full py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 font-semibold text-xs rounded-lg transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5 text-emerald-700" />
                <span>Download Pass</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onViewReservations();
                }}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <span>View All Pickups</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
