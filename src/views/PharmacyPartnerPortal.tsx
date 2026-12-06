import React, { useState } from 'react';
import { Building2, CheckCircle2, XCircle } from 'lucide-react';
import {
  Pharmacy,
  Medicine,
  PickupReservation,
  StockConfidence,
} from '../types';

interface PharmacyPartnerPortalProps {
  pharmacy: Pharmacy;
  pharmacies: Pharmacy[];
  medicines: Medicine[];
  reservations: PickupReservation[];
  onUpdatePharmacyStock: (
    pharmacyId: string,
    medicineId: string,
    confidence: StockConfidence,
    quantity: number,
    price: number
  ) => void;
  onUpdateReservationStatus: (
    reservationId: string,
    status: 'ready_for_pickup' | 'collected' | 'cancelled'
  ) => void;
  onSwitchPharmacy: (pharmacyId: string) => void;
}

export const PharmacyPartnerPortal: React.FC<PharmacyPartnerPortalProps> = ({
  pharmacy,
  pharmacies,
  medicines,
  reservations,
  onUpdatePharmacyStock,
  onUpdateReservationStatus,
  onSwitchPharmacy,
}) => {
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [editQty, setEditQty] = useState<number>(0);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editConfidence, setEditConfidence] =
    useState<StockConfidence>('confirmed_stock');

  const pharmacyReservations = reservations.filter(
    (r) => r.pharmacyId === pharmacy.id
  );

  const handleStartEdit = (
    medId: string,
    currentStock: any,
    defaultMrp: number
  ) => {
    setEditingMedId(medId);
    setEditQty(currentStock?.quantity || 10);
    setEditPrice(currentStock?.price || defaultMrp);
    setEditConfidence(currentStock?.confidence || 'confirmed_stock');
  };

  const handleSaveStock = (medId: string) => {
    const safeQty =
      editConfidence === 'out_of_stock' ? 0 : Math.max(0, Math.round(editQty));
    const safePrice = Math.max(1, Math.round(editPrice));
    onUpdatePharmacyStock(
      pharmacy.id,
      medId,
      editConfidence,
      safeQty,
      safePrice
    );
    setEditingMedId(null);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header bar with Multi-City Chemist Switcher */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
              <Building2 className="w-4 h-4" />
              <span>Retail Chemist Partner Portal · CDSCO Verified</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              {pharmacy.name}
            </h1>
            <p className="text-xs text-slate-400">
              Drug Licence:{' '}
              <strong className="text-white font-mono">
                {pharmacy.dlNumber}
              </strong>{' '}
              · {pharmacy.locality}, {pharmacy.city} · Pharmacist:{' '}
              {pharmacy.pharmacistName}
            </p>
          </div>

          <div className="bg-slate-800 p-2.5 rounded-xl border border-slate-700 shrink-0 text-xs">
            <label className="text-slate-400 block mb-1">
              Simulate Chemist Store ({pharmacies.length} across 6 cities):
            </label>
            <select
              value={pharmacy.id}
              onChange={(e) => {
                setEditingMedId(null);
                onSwitchPharmacy(e.target.value);
              }}
              className="bg-slate-900 text-white border border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-medium focus:outline-none max-w-[260px]"
            >
              {pharmacies.map((p) => (
                <option key={p.id} value={p.id}>
                  [{p.city}] {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chemist KPI metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-800 text-xs">
          <div className="bg-slate-800/60 p-3 rounded-lg">
            <span className="text-slate-400 block">Active 4-Hr Holds</span>
            <span className="text-xl font-bold font-mono text-emerald-400">
              {
                pharmacyReservations.filter(
                  (r) => r.status === 'ready_for_pickup'
                ).length
              }
            </span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-lg">
            <span className="text-slate-400 block">Completed Pickups</span>
            <span className="text-xl font-bold font-mono text-white">
              {
                pharmacyReservations.filter((r) => r.status === 'collected')
                  .length
              }
            </span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-lg">
            <span className="text-slate-400 block">Average Response Time</span>
            <span className="text-xl font-bold font-mono text-white">
              ~{pharmacy.averageResponseMins} mins
            </span>
          </div>
          <div className="bg-slate-800/60 p-3 rounded-lg">
            <span className="text-slate-400 block">Store Rating</span>
            <span className="text-xl font-bold font-mono text-emerald-400">
              ★ {pharmacy.rating}
            </span>
          </div>
        </div>
      </div>

      {/* Incoming Counter Reservations */}
      <div className="space-y-3">
        <div>
          <h2 className="font-bold text-slate-900 text-base">
            Incoming Counter Reservations ({pharmacyReservations.length})
          </h2>
          <p className="text-xs text-slate-500">
            Medicines reserved by nearby patients with token verification
          </p>
        </div>

        {pharmacyReservations.length === 0 ? (
          <div className="bg-white p-6 rounded-xl border border-slate-200 text-center text-xs text-slate-500">
            No active reservations for this pharmacy yet. Incoming customer reservations will appear here immediately.
          </div>
        ) : (
          <div className="space-y-3">
            {pharmacyReservations.map((res) => (
              <div
                key={res.id}
                className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      #{res.reservationNumber}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs font-semibold text-slate-800">
                      {res.customerName}
                    </span>
                    <span className="text-xs font-mono text-slate-500">
                      ({res.customerPhone})
                    </span>
                  </div>
                  <div className="text-xs text-slate-600">
                    {res.items
                      .map((i) => `${i.quantity}x ${i.medicineName}`)
                      .join(', ')}{' '}
                    · Total:{' '}
                    <strong className="font-mono text-slate-900">
                      ₹{res.totalAmount}
                    </strong>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Hold status: {res.expiresAt}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {res.status === 'ready_for_pickup' ||
                  res.status === 'active' ? (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateReservationStatus(res.id, 'collected')
                        }
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold"
                      >
                        Mark Collected &amp; Paid
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateReservationStatus(res.id, 'cancelled')
                        }
                        className="px-3 py-1.5 border border-slate-200 hover:bg-rose-50 hover:text-rose-700 text-slate-700 rounded-lg text-xs font-medium"
                      >
                        Cancel Hold
                      </button>
                    </>
                  ) : res.status === 'collected' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Collected &amp; Handed Over</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-800 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded">
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Hold Cancelled</span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Store Inventory & Stock Management */}
      <div className="space-y-3">
        <div>
          <h2 className="font-bold text-slate-900 text-base">
            Manage Live Stock &amp; Counter Pricing
          </h2>
          <p className="text-xs text-slate-500">
            Update shelf inventory to immediately reflect on patient searches and pharmacy detail views
          </p>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Medicine Brand</th>
                <th className="py-3 px-4">Salt / Strength</th>
                <th className="py-3 px-4">Stock Status</th>
                <th className="py-3 px-4">Quantity</th>
                <th className="py-3 px-4">Your Price (₹)</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {medicines.map((med) => {
                const stock = pharmacy.stockInventory[med.id] || {
                  confidence: 'out_of_stock' as StockConfidence,
                  quantity: 0,
                  price: med.averagePharmacyPrice,
                  lastUpdated: 'Not stocked',
                };
                const isEditing = editingMedId === med.id;

                return (
                  <tr key={med.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4 font-bold text-slate-900">
                      {med.brandName}
                      <span className="block font-normal text-slate-400 text-[10px]">
                        {med.packSize}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {med.genericSalt}
                    </td>
                    <td className="py-3 px-4">
                      {isEditing ? (
                        <select
                          value={editConfidence}
                          onChange={(e) =>
                            setEditConfidence(e.target.value as StockConfidence)
                          }
                          className="bg-slate-50 border border-slate-300 rounded px-2 py-1 text-xs"
                        >
                          <option value="confirmed_stock">Confirmed Stock</option>
                          <option value="likely_stock">Likely Stock</option>
                          <option value="out_of_stock">Out of Stock</option>
                        </select>
                      ) : (
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
                            stock.confidence === 'confirmed_stock'
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : stock.confidence === 'likely_stock'
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {stock.confidence === 'confirmed_stock'
                            ? 'Confirmed Stock'
                            : stock.confidence === 'likely_stock'
                            ? 'Likely Stock'
                            : 'Out of Stock'}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">
                      {isEditing ? (
                        <input
                          type="number"
                          min={0}
                          value={editQty}
                          onChange={(e) => setEditQty(Number(e.target.value))}
                          className="w-16 px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                        />
                      ) : (
                        <span>{stock.quantity} units</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      {isEditing ? (
                        <input
                          type="number"
                          min={1}
                          value={editPrice}
                          onChange={(e) => setEditPrice(Number(e.target.value))}
                          className="w-20 px-2 py-1 bg-slate-50 border border-slate-300 rounded text-xs"
                        />
                      ) : (
                        <span>
                          ₹{stock.price}{' '}
                          <span className="font-normal text-slate-400 text-[10px] line-through">
                            ₹{med.mrp}
                          </span>
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      {isEditing ? (
                        <button
                          type="button"
                          onClick={() => handleSaveStock(med.id)}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-xs font-semibold"
                        >
                          Save
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleStartEdit(
                              med.id,
                              stock,
                              med.averagePharmacyPrice
                            )
                          }
                          className="px-2.5 py-1 text-slate-700 bg-slate-100 hover:bg-slate-200 rounded text-xs font-medium"
                        >
                          Update
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
