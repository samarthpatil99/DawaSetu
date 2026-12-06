import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  Filter,
  ShieldCheck,
  MapPin,
  Phone,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
  ShoppingBag,
  ShieldAlert,
  Mic,
  MicOff,
  Languages,
} from 'lucide-react';
import {
  Medicine,
  Pharmacy,
  StockConfidence,
  FamilyMember,
  SearchIntent,
} from '../types';
import {
  searchMedicinesBilingual,
  startVoiceRecognition,
  VoiceRecognitionSession,
} from '../utils/bilingualSearch';
import { evaluateClinicalSafety } from '../utils/clinicalSafetyAndBasket';

interface SearchResultsViewProps {
  searchIntent: SearchIntent;
  medicines: Medicine[];
  pharmacies: Pharmacy[];
  familyMembers: FamilyMember[];
  activeFamilyMemberId: string;
  onSelectFamilyMember: (id: string) => void;
  onSelectMedicine: (medicine: Medicine) => void;
  onSelectPharmacy: (pharmacy: Pharmacy) => void;
  onAddToBasket: (medicineId: string) => void;
  onOpenChat: (pharmacy: Pharmacy, medicine?: Medicine) => void;
  onOpenCall: (pharmacy: Pharmacy) => void;
  onReservePickup: (pharmacy: Pharmacy, medicine: Medicine) => void;
  onNavigatePrescription: () => void;
  selectedCity: string;
  selectedLocality: string;
}

export const SearchResultsView: React.FC<SearchResultsViewProps> = ({
  searchIntent,
  medicines,
  pharmacies,
  familyMembers,
  activeFamilyMemberId,
  onSelectFamilyMember,
  onSelectMedicine,
  onSelectPharmacy,
  onAddToBasket,
  onOpenChat,
  onOpenCall,
  onReservePickup,
  onNavigatePrescription,
  selectedCity,
  selectedLocality,
}) => {
  const [searchQuery, setSearchQuery] = useState(searchIntent.query || '');
  const [filterConfirmedOnly, setFilterConfirmedOnly] = useState(false);
  const [filterOpen24x7, setFilterOpen24x7] = useState(Boolean(searchIntent.open24x7Only));
  const [filterJanAushadhi, setFilterJanAushadhi] = useState(Boolean(searchIntent.janAushadhiOnly));
  const [filterDeliveryOnly, setFilterDeliveryOnly] = useState(false);
  const [maxDistance, setMaxDistance] = useState<number>(15.0);
  const [selectedMedicineTabId, setSelectedMedicineTabId] = useState<string>('');
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const voiceSessionRef = useRef<VoiceRecognitionSession | null>(null);

  // Sync external searchIntent changes (e.g. clicking 24x7 Chemist, Jan Aushadhi, or category chips)
  useEffect(() => {
    setSearchQuery(searchIntent.query || '');
    setFilterOpen24x7(Boolean(searchIntent.open24x7Only));
    setFilterJanAushadhi(Boolean(searchIntent.janAushadhiOnly));
    setSelectedMedicineTabId('');
  }, [searchIntent]);

  useEffect(() => {
    return () => {
      voiceSessionRef.current?.stop();
    };
  }, []);

  const handleToggleVoice = () => {
    if (isListening) {
      voiceSessionRef.current?.stop();
      setIsListening(false);
      return;
    }
    setIsListening(true);
    voiceSessionRef.current = startVoiceRecognition({
      lang: voiceLang,
      onInterimResult: (t) => setSearchQuery(t),
      onFinalResult: (t) => {
        setSearchQuery(t);
        setIsListening(false);
      },
      onError: () => setIsListening(false),
      onEnd: () => setIsListening(false),
    });
  };

  // Bilingual Hindi-English + typo-tolerant search
  const bilingualResult = useMemo(
    () => searchMedicinesBilingual(medicines, searchQuery),
    [medicines, searchQuery]
  );

  const filteredMedicines = bilingualResult.matches;

  // Resolve activeMedicine across the full catalog if explicitly selected (fixes Jan Aushadhi jump bug)
  const activeMedicine = useMemo(() => {
    if (selectedMedicineTabId) {
      const fromFiltered = filteredMedicines.find((m) => m.id === selectedMedicineTabId);
      if (fromFiltered) return fromFiltered;
      const fromCatalog = medicines.find((m) => m.id === selectedMedicineTabId);
      if (fromCatalog) return fromCatalog;
    }
    return filteredMedicines[0] || null;
  }, [selectedMedicineTabId, filteredMedicines, medicines]);

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeFamilyMemberId) || null,
    [familyMembers, activeFamilyMemberId]
  );

  const safetyWarnings = useMemo(() => {
    if (!activeMedicine) return [];
    return evaluateClinicalSafety({
      candidateMedicines: [activeMedicine],
      allCatalogMedicines: medicines,
      familyMember: activeMember,
    });
  }, [activeMedicine, medicines, activeMember]);

  // Find city-scoped pharmacies stocking activeMedicine and apply active filters
  const matchingPharmacies = useMemo(() => {
    if (!activeMedicine) return [];
    return pharmacies
      .map((ph) => {
        const stockInfo = ph.stockInventory[activeMedicine.id] || {
          confidence: 'awaiting_reply' as StockConfidence,
          quantity: 0,
          price: activeMedicine.mrp,
          lastUpdated: 'Inquire with pharmacist',
        };
        return {
          ...ph,
          activeStock: stockInfo,
        };
      })
      .filter((ph) => {
        if (filterConfirmedOnly && ph.activeStock.confidence !== 'confirmed_stock') {
          return false;
        }
        if (
          filterOpen24x7 &&
          !ph.openTime.toLowerCase().includes('24') &&
          ph.type !== '24x7 Hospital Chemist'
        ) {
          return false;
        }
        if (filterJanAushadhi && ph.type !== 'Jan Aushadhi Kendra') {
          return false;
        }
        if (filterDeliveryOnly && !ph.deliveryAvailable) return false;
        if (ph.distanceKm > maxDistance) return false;
        return true;
      })
      .sort((a, b) => {
        const rank = (conf: StockConfidence) =>
          conf === 'confirmed_stock'
            ? 0
            : conf === 'likely_stock'
            ? 1
            : conf === 'awaiting_reply'
            ? 2
            : 3;
        const diff = rank(a.activeStock.confidence) - rank(b.activeStock.confidence);
        if (diff !== 0) return diff;
        return a.distanceKm - b.distanceKm;
      });
  }, [
    activeMedicine,
    pharmacies,
    filterConfirmedOnly,
    filterOpen24x7,
    filterJanAushadhi,
    filterDeliveryOnly,
    maxDistance,
  ]);

  const genericAlternative = useMemo(() => {
    if (!activeMedicine?.genericAlternativeId) return null;
    return medicines.find((m) => m.id === activeMedicine.genericAlternativeId) || null;
  }, [activeMedicine, medicines]);

  return (
    <div className="space-y-8">
      {/* Search Header Bar */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          <div className="relative flex-1 flex items-center bg-slate-50 border border-slate-200 rounded-lg focus-within:bg-white focus-within:border-emerald-500 transition-colors">
            <Search className="w-5 h-5 text-slate-400 ml-3.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSelectedMedicineTabId('');
              }}
              placeholder="Search brand, salt, or Hindi symptom (e.g. bukhar, sugar, गैस)..."
              className="w-full pl-2.5 pr-2 py-2.5 bg-transparent text-sm text-slate-900 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setVoiceLang(voiceLang === 'en-IN' ? 'hi-IN' : 'en-IN')}
              className="px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-200/70 rounded mr-1 shrink-0 inline-flex items-center gap-1"
              title="Toggle voice language (English / Hindi)"
            >
              <Languages className="w-3.5 h-3.5 text-emerald-600" />
              <span>{voiceLang === 'en-IN' ? 'EN' : 'हिं'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleVoice}
              aria-label="Voice search"
              className={`p-2 mr-1 rounded-md transition-colors ${
                isListening
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'text-slate-500 hover:text-emerald-600 hover:bg-slate-200/70'
              }`}
            >
              {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 shrink-0">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                <strong>
                  {selectedLocality}, {selectedCity}
                </strong>
              </span>
            </span>

            {familyMembers.length > 0 && (
              <select
                value={activeFamilyMemberId}
                onChange={(e) => onSelectFamilyMember(e.target.value)}
                aria-label="Check clinical safety for family member"
                className="bg-slate-100 border border-slate-200 rounded-md px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none"
              >
                {familyMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    Safety Check: {m.name} ({m.relation})
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* Bilingual Symptom Expansion Notice */}
        {bilingualResult.detectedHint && (
          <div className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-900 px-3 py-2 rounded-lg flex items-center gap-2">
            <Languages className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Matched bilingual query <strong>&ldquo;{searchQuery}&rdquo;</strong> →{' '}
              <strong>{bilingualResult.detectedHint}</strong>
            </span>
          </div>
        )}

        {/* Filter bar */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-1 text-slate-500 mr-2 font-medium">
            <Filter className="w-3.5 h-3.5" />
            <span>Filters:</span>
          </div>

          <button
            type="button"
            onClick={() => setFilterConfirmedOnly(!filterConfirmedOnly)}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterConfirmedOnly
                ? 'bg-emerald-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Confirmed Stock Only
          </button>

          <button
            type="button"
            onClick={() => setFilterOpen24x7(!filterOpen24x7)}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterOpen24x7
                ? 'bg-rose-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            24x7 Chemists
          </button>

          <button
            type="button"
            onClick={() => setFilterJanAushadhi(!filterJanAushadhi)}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterJanAushadhi
                ? 'bg-teal-700 text-white font-semibold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Jan Aushadhi Only
          </button>

          <button
            type="button"
            onClick={() => setFilterDeliveryOnly(!filterDeliveryOnly)}
            className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
              filterDeliveryOnly
                ? 'bg-emerald-600 text-white font-semibold'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Delivery Available
          </button>

          <div className="flex items-center gap-1.5 ml-auto text-slate-500">
            <span>Radius:</span>
            <select
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              aria-label="Filter pharmacies by radius in kilometers"
              className="bg-slate-100 border border-slate-200 rounded px-2 py-1 text-xs text-slate-700 font-medium focus:outline-none"
            >
              <option value={3.0}>Within 3.0 km</option>
              <option value={6.0}>Within 6.0 km</option>
              <option value={15.0}>Within 15.0 km</option>
              <option value={50.0}>All {selectedCity}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main 2-Column Layout */}
      {!activeMedicine ? (
        <div className="bg-white rounded-xl p-12 text-center border border-slate-200 space-y-4">
          <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
            <Search className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-slate-900 text-base">
            No exact medicine matches found
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            We couldn&apos;t locate &ldquo;{searchQuery}&rdquo; in the instant catalog. Upload your doctor&apos;s prescription for direct verification by licensed pharmacies in {selectedCity}.
          </p>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg"
            >
              Clear Search
            </button>
            <button
              type="button"
              onClick={onNavigatePrescription}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
            >
              Upload Prescription Instead
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Matched Medicines & Safety Alerts (5 cols) */}
          <div className="lg:col-span-5 space-y-6">
            {/* Family Clinical Safety Warnings for Active Medicine */}
            {safetyWarnings.length > 0 && (
              <div className="space-y-2">
                {safetyWarnings.map((warn) => (
                  <div
                    key={warn.id}
                    className={`rounded-xl p-4 border text-xs flex items-start gap-2.5 ${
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
                    <div className="space-y-0.5">
                      <div className="font-bold">{warn.title}</div>
                      <p className="leading-relaxed">{warn.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Matching Medicine List */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Matching Medicines ({filteredMedicines.length})
              </h3>
              <div className="space-y-2">
                {filteredMedicines.map((med) => {
                  const isSelected = med.id === activeMedicine.id;
                  return (
                    <div
                      key={med.id}
                      onClick={() => setSelectedMedicineTabId(med.id)}
                      className={`p-4 rounded-xl border transition-all cursor-pointer text-left ${
                        isSelected
                          ? 'bg-white border-emerald-600 ring-2 ring-emerald-600/10 shadow-sm'
                          : 'bg-white/80 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h4 className="font-bold text-slate-900 text-sm">
                            {med.brandName}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {med.genericSalt}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                            med.scheduleType.includes('H')
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {med.scheduleType}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between text-xs pt-2 border-t border-slate-100">
                        <span className="text-slate-500">
                          {med.dosageForm} · {med.packSize}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-slate-900">
                            MRP ₹{med.mrp}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddToBasket(med.id);
                            }}
                            className="px-2 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded text-[11px] font-semibold inline-flex items-center gap-1"
                          >
                            <ShoppingBag className="w-3 h-3" />
                            <span>+ Basket</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Medicine Clinical Insight Card */}
            <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">Therapeutic Class</span>
                <span className="text-slate-600 text-right">
                  {activeMedicine.therapeuticClass}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">Manufacturer</span>
                <span className="text-slate-600 text-right">
                  {activeMedicine.manufacturer}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-slate-900">Prescription Mandate</span>
                <span
                  className={
                    activeMedicine.prescriptionRequired
                      ? 'text-rose-700 font-semibold'
                      : 'text-emerald-700 font-semibold'
                  }
                >
                  {activeMedicine.prescriptionRequired
                    ? `Required (${activeMedicine.scheduleType})`
                    : 'OTC (No Prescription)'}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200 text-slate-500 leading-relaxed">
                <strong className="text-slate-700 block mb-1">CDSCO Statutory Notice:</strong>
                {activeMedicine.cdscoNotice}
              </div>

              <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAddToBasket(activeMedicine.id)}
                  className="py-2 text-center text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-emerald-700" />
                  <span>Add to Basket</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectMedicine(activeMedicine)}
                  className="py-2 text-center text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors flex items-center justify-center gap-1.5"
                >
                  <span>Full Clinical Details</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Same-Salt Jan Aushadhi Generic Suggestion Card */}
            {genericAlternative && (
              <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-teal-800 font-bold text-xs uppercase tracking-wider">
                  <Sparkles className="w-4 h-4 text-teal-700" />
                  <span>Cost-Saving Generic Equivalent</span>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {genericAlternative.brandName}
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Same active salt: <strong>{genericAlternative.genericSalt}</strong>
                  </p>
                </div>

                <div className="bg-white rounded-lg p-3 border border-teal-100 flex items-center justify-between text-xs">
                  <div>
                    <span className="text-slate-400 block">Price Comparison</span>
                    <div className="font-mono text-emerald-700 font-bold text-sm">
                      ₹{genericAlternative.mrp}{' '}
                      <span className="text-slate-400 font-normal line-through">
                        ₹{activeMedicine.mrp}
                      </span>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-emerald-700 font-bold text-xs">
                      Save ₹{activeMedicine.mrp - genericAlternative.mrp} (
                      {Math.round(
                        ((activeMedicine.mrp - genericAlternative.mrp) /
                          activeMedicine.mrp) *
                          100
                      )}
                      %)
                    </span>
                    <span className="text-[10px] text-slate-500 block">
                      PMBJP Government Stores
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-teal-900 bg-teal-100/60 p-2.5 rounded-lg flex items-start gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-teal-700 shrink-0 mt-0.5" />
                  <span>
                    <strong>Clinical Note:</strong> Consult your prescribing doctor or registered pharmacist before substituting chronic Schedule H brands.
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedMedicineTabId(genericAlternative.id);
                    setFilterJanAushadhi(true);
                  }}
                  className="w-full py-2 bg-teal-700 hover:bg-teal-800 text-white font-semibold text-xs rounded-lg transition-colors"
                >
                  Find Jan Aushadhi Stores Stocking This
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Pharmacy Results & Stock Confidence Cards (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Verified Pharmacies in {selectedCity} for {activeMedicine.brandName}
                </h3>
                <p className="text-xs text-slate-500">
                  {matchingPharmacies.length} verified chemist
                  {matchingPharmacies.length === 1 ? '' : 's'} matching active filters
                </p>
              </div>
              <span className="text-xs text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                Live Stock Radar
              </span>
            </div>

            {matchingPharmacies.length === 0 ? (
              <div className="bg-white rounded-xl p-8 border border-slate-200 text-center space-y-3">
                <AlertTriangle className="w-8 h-8 text-amber-500 mx-auto" />
                <h4 className="font-bold text-slate-900 text-sm">
                  No pharmacies match current filter criteria
                </h4>
                <p className="text-xs text-slate-500">
                  Try expanding the search radius or clearing restrictive store filters.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFilterConfirmedOnly(false);
                    setFilterOpen24x7(false);
                    setFilterJanAushadhi(false);
                    setFilterDeliveryOnly(false);
                    setMaxDistance(50.0);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-xs font-semibold rounded-lg text-slate-800"
                >
                  Reset All Filters
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {matchingPharmacies.map((pharmacy) => {
                  const stock = pharmacy.activeStock;
                  const isConfirmed = stock.confidence === 'confirmed_stock';
                  const isLikely = stock.confidence === 'likely_stock';
                  const isOutOfStock = stock.confidence === 'out_of_stock';

                  return (
                    <div
                      key={pharmacy.id}
                      className="bg-white rounded-xl p-5 border border-slate-200 hover:border-slate-300 hover:shadow-xs transition-all space-y-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectPharmacy(pharmacy)}
                              className="font-bold text-slate-900 text-sm sm:text-base hover:text-emerald-700 text-left transition-colors"
                            >
                              {pharmacy.name}
                            </button>
                            <span className="text-xs text-slate-400">·</span>
                            <span className="text-xs font-mono text-slate-500">
                              {pharmacy.type}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono text-slate-700">
                              DL: {pharmacy.dlNumber}
                            </span>
                            <span>·</span>
                            <span className="text-emerald-700 font-medium flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />{' '}
                              State Verified
                            </span>
                            <span>·</span>
                            <span className="font-mono">{pharmacy.distanceKm} km</span>
                          </div>
                        </div>

                        {/* Stock Confidence Badge */}
                        <div className="shrink-0 text-right">
                          {isConfirmed && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Confirmed ({stock.quantity} Units)</span>
                            </div>
                          )}
                          {isLikely && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>Likely Stock (~{stock.quantity})</span>
                            </div>
                          )}
                          {isOutOfStock && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-rose-50 text-rose-800 border border-rose-200 text-xs font-semibold">
                              <span>Out of Stock</span>
                            </div>
                          )}
                          {!isConfirmed && !isLikely && !isOutOfStock && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-xs font-medium">
                              <span>Inquire Availability</span>
                            </div>
                          )}
                          <span className="block text-[10px] text-slate-400 mt-1">
                            Updated {stock.lastUpdated}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 bg-slate-50 rounded-lg text-xs">
                        <div>
                          <span className="text-slate-400 block">Chemist Shelf Price</span>
                          <div className="font-mono font-bold text-slate-900 text-sm">
                            ₹{stock.price}{' '}
                            <span className="text-slate-400 font-normal line-through">
                              ₹{activeMedicine.mrp}
                            </span>
                          </div>
                        </div>

                        <div>
                          <span className="text-slate-400 block">Pharmacist on Duty</span>
                          <span className="font-medium text-slate-800 truncate block">
                            {pharmacy.pharmacistName}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-400 block">Delivery / Pickup</span>
                          <span className="font-medium text-slate-800">
                            {pharmacy.deliveryAvailable
                              ? `Delivery (< ${pharmacy.homeDeliveryRadiusKm} km)`
                              : 'Counter pickup only'}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5 text-slate-400" />
                          <span>
                            Avg reply:{' '}
                            <strong className="text-slate-800 font-medium">
                              ~{pharmacy.averageResponseMins} mins
                            </strong>
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenCall(pharmacy)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                          >
                            <Phone className="w-3.5 h-3.5 text-slate-600" />
                            <span>Call</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenChat(pharmacy, activeMedicine)}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-slate-600" />
                            <span>Chat</span>
                          </button>

                          {isOutOfStock ? (
                            <button
                              type="button"
                              onClick={() => onOpenChat(pharmacy, activeMedicine)}
                              className="px-4 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-semibold rounded-lg transition-colors"
                            >
                              Ask Restock ETA
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReservePickup(pharmacy, activeMedicine)}
                              className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs"
                            >
                              Reserve for Pickup
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
