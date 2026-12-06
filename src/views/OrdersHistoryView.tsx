import React from 'react';
import {
  Clock,
  Phone,
  MapPin,
  AlertTriangle,
  Download,
  Navigation,
  XCircle,
  CheckCircle2,
} from 'lucide-react';
import { PickupReservation } from '../types';
import { QrCodeMatrix } from '../components/QrCodeMatrix';
import { downloadPickupTokenPass } from '../utils/printablePass';

interface OrdersHistoryViewProps {
  reservations: PickupReservation[];
  onOpenPharmacyDirections: (pharmacyId: string) => void;
  onCancelReservation: (reservationId: string) => void;
  onNavigateHome: () => void;
}

export const OrdersHistoryView: React.FC<OrdersHistoryViewProps> = ({
  reservations,
  onOpenPharmacyDirections,
  onCancelReservation,
  onNavigateHome,
}) => {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Counter Pickup Reservations
          </h1>
          <p className="text-xs text-slate-500">
            Tokens reserved with licensed neighborhood chemists. Download your QR pass or view turn-by-turn routes.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateHome}
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
        >
          + Find More Medicines
        </button>
      </div>

      {reservations.length === 0 ? (
        <div className="bg-white rounded-xl p-12 border border-slate-200 text-center space-y-3">
          <Clock className="w-10 h-10 text-slate-300 mx-auto" />
          <h3 className="font-bold text-slate-900 text-sm">
            No active pickup reservations
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            When you find a medicine at a nearby pharmacy, you can hold it for 4 hours so it won&apos;t sell out before you arrive.
          </p>
          <button
            type="button"
            onClick={onNavigateHome}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg mt-2"
          >
            Find Medicines Nearby
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {reservations.map((res) => {
            const isReady = res.status === 'ready_for_pickup' || res.status === 'active';
            const isCollected = res.status === 'collected';
            const isCancelled = res.status === 'cancelled';

            return (
              <div
                key={res.id}
                className={`bg-white rounded-xl p-5 border transition-all space-y-4 shadow-xs ${
                  isCancelled
                    ? 'border-slate-200 opacity-75'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      #{res.reservationNumber}
                    </span>
                    <span className="text-xs text-slate-400">·</span>

                    {isReady && (
                      <span className="text-xs font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>Ready for Counter Pickup</span>
                      </span>
                    )}
                    {isCollected && (
                      <span className="text-xs font-semibold text-blue-800 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Collected &amp; Paid</span>
                      </span>
                    )}
                    {isCancelled && (
                      <span className="text-xs font-semibold text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 inline-flex items-center gap-1">
                        <XCircle className="w-3 h-3" />
                        <span>Hold Cancelled</span>
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    Reserved: {res.reservedAt}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
                  {/* Left: Pharmacy details */}
                  <div className="md:col-span-8 space-y-2.5">
                    <div>
                      <h4 className="font-bold text-slate-900 text-base">
                        {res.pharmacyName}
                      </h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{res.pharmacyAddress}</span>
                      </p>
                    </div>

                    <div className="bg-slate-50 rounded-lg p-3 space-y-1.5 text-xs">
                      {res.items.map((item, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between font-medium text-slate-800"
                        >
                          <span>
                            {item.quantity}x {item.medicineName}
                          </span>
                          <span className="font-mono">
                            ₹{item.quantity * item.unitPrice}
                          </span>
                        </div>
                      ))}
                      <div className="pt-1.5 border-t border-slate-200 flex justify-between font-bold text-slate-900">
                        <span>Total Counter Amount:</span>
                        <span className="font-mono text-emerald-700">
                          ₹{res.totalAmount}
                        </span>
                      </div>
                    </div>

                    {res.prescriptionRequired && (
                      <div className="flex items-center gap-1.5 text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded border border-amber-200">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>
                          Prescription Required: Show original doctor Rx to pharmacist at counter.
                        </span>
                      </div>
                    )}

                    {/* Action Row */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => downloadPickupTokenPass(res)}
                        className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download Pickup Pass</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenPharmacyDirections(res.pharmacyId)}
                        className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Map &amp; Route</span>
                      </button>

                      {isReady && (
                        <button
                          type="button"
                          onClick={() => onCancelReservation(res.id)}
                          className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold rounded-lg transition-colors"
                        >
                          Cancel Hold
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Right: Deterministic SVG QR Token & Hold Expiry */}
                  <div className="md:col-span-4 bg-slate-50 border border-slate-200 rounded-xl p-4 text-center space-y-2">
                    <div className="w-28 h-28 bg-white border border-slate-300 rounded-lg mx-auto flex flex-col items-center justify-center p-1.5">
                      <QrCodeMatrix token={res.qrToken} size={84} />
                      <span className="font-mono text-[8.5px] text-slate-500 mt-1 truncate max-w-full">
                        {res.qrToken}
                      </span>
                    </div>
                    <div className="text-xs">
                      <span className="text-slate-500 block text-[11px]">
                        Hold Status
                      </span>
                      <span
                        className={`font-semibold ${
                          isCancelled
                            ? 'text-rose-700'
                            : isCollected
                            ? 'text-blue-700'
                            : 'text-emerald-800'
                        }`}
                      >
                        {isCancelled
                          ? 'Cancelled'
                          : isCollected
                          ? 'Completed at Counter'
                          : res.expiresAt}
                      </span>
                    </div>
                    <div className="pt-1">
                      <a
                        href={`tel:${res.pharmacyPhone}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{res.pharmacyPhone}</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
