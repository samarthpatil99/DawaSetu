import React from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle2,
  Star,
  ShoppingBag,
} from 'lucide-react';
import { Pharmacy, Medicine } from '../types';
import { PharmacyLocationMap } from '../components/PharmacyLocationMap';

interface PharmacyDetailViewProps {
  pharmacy: Pharmacy;
  medicines: Medicine[];
  onBack: () => void;
  onSelectMedicine: (medicine: Medicine) => void;
  onAddToBasket: (medicineId: string) => void;
  onReservePickup: (pharmacy: Pharmacy, medicine: Medicine) => void;
  onOpenChat: (pharmacy: Pharmacy) => void;
  onOpenCall: (pharmacy: Pharmacy) => void;
  selectedCity?: string;
  selectedLocality?: string;
}

export const PharmacyDetailView: React.FC<PharmacyDetailViewProps> = ({
  pharmacy,
  medicines,
  onBack,
  onSelectMedicine,
  onAddToBasket,
  onReservePickup,
  onOpenChat,
  onOpenCall,
  selectedCity = pharmacy.city,
  selectedLocality = pharmacy.locality,
}) => {
  const stockedItems = Object.entries(pharmacy.stockInventory)
    .map(([medId, stock]) => {
      const med = medicines.find((m) => m.id === medId);
      return {
        medicine: med,
        stock,
      };
    })
    .filter((item) => item.medicine !== undefined);

  return (
    <div className="space-y-8 max-w-5xl mx-auto">
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
      </div>

      {/* Main Pharmacy Profile Header */}
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 pb-6 border-b border-slate-100">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-1 rounded bg-slate-100 text-slate-800">
                {pharmacy.type}
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                State Drugs Control Approved
              </span>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs text-slate-500 font-mono">
                {pharmacy.distanceKm} km from {selectedLocality}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              {pharmacy.name}
            </h1>

            <div className="text-xs text-slate-600 space-y-1">
              <p className="flex items-center gap-1.5 text-slate-700">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {pharmacy.address}, {pharmacy.city} - {pharmacy.pincode}
                </span>
              </p>
              <p>
                Lead Pharmacist:{' '}
                <strong className="text-slate-900">{pharmacy.pharmacistName}</strong>
              </p>
              <p className="font-mono text-slate-700">
                Official Drug Licence (DL):{' '}
                <strong className="text-slate-900">{pharmacy.dlNumber}</strong>
              </p>
            </div>
          </div>

          <div className="bg-slate-50 p-5 rounded-xl border border-slate-200 text-right md:w-60 space-y-2 shrink-0">
            <div className="flex items-center justify-end gap-1 text-emerald-800 font-bold font-mono text-lg">
              <Star className="w-4 h-4 fill-emerald-600 text-emerald-600" />
              <span>{pharmacy.rating}</span>
              <span className="text-xs text-slate-500 font-normal">
                ({pharmacy.totalReviews} reviews)
              </span>
            </div>

            <div className="text-xs text-slate-600">
              <span className="text-slate-400 block">Operating Hours</span>
              <span className="font-semibold text-slate-900">
                {pharmacy.openTime} – {pharmacy.closeTime}
              </span>
              <span className="text-[11px] text-emerald-700 block mt-0.5">
                {pharmacy.isOpenNow ? 'Open Now' : 'Closed'}
              </span>
            </div>

            <div className="pt-2 border-t border-slate-200 text-xs text-slate-500 text-left">
              <span>
                Avg Inquiry Response:{' '}
                <strong className="text-slate-800">
                  {pharmacy.averageResponseMins} mins
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Store Highlights */}
        <div className="space-y-3">
          <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">
            Verified Store Capabilities &amp; Services
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {pharmacy.features.map((feat) => (
              <div
                key={feat}
                className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-medium text-slate-800">{feat}</span>
              </div>
            ))}
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="font-medium text-slate-800">
                {pharmacy.deliveryAvailable
                  ? `Delivery (< ${pharmacy.homeDeliveryRadiusKm} km)`
                  : 'Counter Pickup Only'}
              </span>
            </div>
          </div>
        </div>

        {/* Contact Actions */}
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => onOpenCall(pharmacy)}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors"
          >
            <Phone className="w-3.5 h-3.5 text-slate-600" />
            <span>Call Pharmacist ({pharmacy.phone})</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenChat(pharmacy)}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-2 transition-colors"
          >
            <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
            <span>Live Chat Inquiry</span>
          </button>
        </div>
      </div>

      {/* Interactive Pharmacy Location & Multi-Mode Route Verification Map */}
      <PharmacyLocationMap
        pharmacy={pharmacy}
        selectedCity={selectedCity}
        selectedLocality={selectedLocality}
      />

      {/* Live Inventory List */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            Live Verified Inventory ({stockedItems.length} Products Checked)
          </h2>
          <p className="text-xs text-slate-500">
            Real-time stock reported directly by {pharmacy.name}
          </p>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Medicine &amp; Salt</th>
                <th className="py-3 px-4">Dosage Form</th>
                <th className="py-3 px-4">Stock Status</th>
                <th className="py-3 px-4">Chemist Price</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {stockedItems.map((item) => {
                const med = item.medicine!;
                const isConfirmed = item.stock.confidence === 'confirmed_stock';
                const isOutOfStock = item.stock.confidence === 'out_of_stock';
                return (
                  <tr key={med.id} className="hover:bg-slate-50/50">
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => onSelectMedicine(med)}
                        className="font-bold text-slate-900 hover:text-emerald-700 text-left"
                      >
                        {med.brandName}
                      </button>
                      <p className="text-slate-500 text-[11px]">{med.genericSalt}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600">
                      {med.dosageForm} · {med.packSize}
                    </td>
                    <td className="py-3 px-4">
                      {isConfirmed ? (
                        <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Confirmed: {item.stock.quantity} in stock
                        </span>
                      ) : isOutOfStock ? (
                        <span className="text-[11px] font-semibold text-rose-800 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                          Out of stock
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Likely in stock
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">
                      ₹{item.stock.price}{' '}
                      <span className="text-slate-400 font-normal line-through text-[11px]">
                        ₹{med.mrp}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAddToBasket(med.id)}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg text-xs inline-flex items-center gap-1"
                        >
                          <ShoppingBag className="w-3 h-3" />
                          <span>+ Basket</span>
                        </button>
                        {!isOutOfStock && (
                          <button
                            type="button"
                            onClick={() => onReservePickup(pharmacy, med)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-colors shadow-xs"
                          >
                            Reserve
                          </button>
                        )}
                      </div>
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
