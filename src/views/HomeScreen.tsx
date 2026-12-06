import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  UploadCloud,
  MapPin,
  ShieldCheck,
  Clock,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  ChevronRight,
  ArrowRight,
  Mic,
  MicOff,
  Heart,
  Pill,
  Activity,
  Baby,
  UserCheck,
  Flame,
  Stethoscope,
  Droplets,
  Zap,
  ShoppingBag,
  Languages,
} from 'lucide-react';
import { Medicine, Pharmacy, RefillReminder, SearchIntent } from '../types';
import {
  startVoiceRecognition,
  VoiceRecognitionSession,
} from '../utils/bilingualSearch';

interface HomeScreenProps {
  onSearch: (intent: SearchIntent) => void;
  onSelectMedicine: (medicine: Medicine) => void;
  onSelectPharmacy: (pharmacy: Pharmacy) => void;
  onAddToBasket: (medicineId: string) => void;
  onNavigate: (tab: string) => void;
  medicines: Medicine[];
  pharmacies: Pharmacy[];
  refillReminders: RefillReminder[];
  selectedCity: string;
  selectedLocality: string;
  recentSearches: string[];
}

const BILINGUAL_QUICK_PHRASES = [
  { label: 'बुखार / Bukhar', query: 'bukhar' },
  { label: 'शुगर / Sugar', query: 'sugar' },
  { label: 'गैस / Acidity', query: 'gas' },
  { label: 'BP / Telma 40', query: 'Telma 40' },
  { label: 'जन औषधि / Generic', query: 'Jan Aushadhi' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSearch,
  onSelectMedicine,
  onSelectPharmacy,
  onAddToBasket,
  onNavigate,
  medicines,
  pharmacies,
  refillReminders,
  selectedCity,
  selectedLocality,
  recentSearches,
}) => {
  const [searchInput, setSearchInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<'en-IN' | 'hi-IN'>('en-IN');
  const [voiceFeedback, setVoiceFeedback] = useState<string | null>(null);
  const voiceSessionRef = useRef<VoiceRecognitionSession | null>(null);

  useEffect(() => {
    return () => {
      voiceSessionRef.current?.stop();
    };
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch({ query: searchInput.trim() });
  };

  const handleToggleVoiceSearch = () => {
    if (isListening) {
      voiceSessionRef.current?.stop();
      setIsListening(false);
      return;
    }

    setVoiceFeedback(null);
    setIsListening(true);

    voiceSessionRef.current = startVoiceRecognition({
      lang: voiceLang,
      onInterimResult: (interim) => {
        setSearchInput(interim);
      },
      onFinalResult: (transcript) => {
        setSearchInput(transcript);
        setIsListening(false);
        setVoiceFeedback(null);
        onSearch({ query: transcript });
      },
      onError: (reason) => {
        setVoiceFeedback(reason);
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
  };

  const categories = [
    { name: 'Diabetes', icon: Droplets, color: 'text-blue-600', bg: 'bg-blue-50', query: 'Diabetes' },
    { name: 'Cardiology / BP', icon: Heart, color: 'text-rose-600', bg: 'bg-rose-50', query: 'Cardiology' },
    { name: 'Thyroid', icon: Activity, color: 'text-amber-600', bg: 'bg-amber-50', query: 'Thyroid' },
    { name: 'Fever & Pain', icon: Flame, color: 'text-orange-600', bg: 'bg-orange-50', query: 'Fever' },
    { name: 'Antibiotics', icon: Pill, color: 'text-indigo-600', bg: 'bg-indigo-50', query: 'Antibiotics' },
    { name: 'Gastro & Acidity', icon: Zap, color: 'text-emerald-600', bg: 'bg-emerald-50', query: 'Gastro' },
    { name: 'Child Care', icon: Baby, color: 'text-purple-600', bg: 'bg-purple-50', query: 'Child Care' },
    { name: 'Elder Care', icon: UserCheck, color: 'text-teal-600', bg: 'bg-teal-50', query: 'Elder Care' },
  ];

  return (
    <div className="space-y-12">
      {/* Search-First Hero Section */}
      <section className="bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white pt-10 pb-14 px-4 sm:px-6 rounded-2xl shadow-sm border border-slate-800">
        <div className="max-w-4xl mx-auto text-center space-y-6">
          {/* Location indicator */}
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800/90 border border-slate-700 text-xs text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              Finding stock across <strong>{pharmacies.length} verified pharmacies</strong> in{' '}
              <strong className="text-white font-semibold">
                {selectedLocality}, {selectedCity}
              </strong>
            </span>
          </div>

          <div className="space-y-3">
            <h1
              className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white max-w-2xl mx-auto"
              style={{ textWrap: 'balance' }}
            >
              Find medicines in verified nearby pharmacies
            </h1>
            <p className="text-slate-300 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
              Search in English or Hindi (e.g. &ldquo;Telma 40&rdquo;, &ldquo;बुखार&rdquo;, &ldquo;gas&rdquo;), compare shelf prices, check family allergies, and reserve 4-hour counter pickup.
            </p>
          </div>

          {/* Large Bilingual & Live Voice Medicine Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative max-w-2xl mx-auto space-y-3">
            <div className="relative flex items-center bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden p-1.5">
              <div className="pl-3 pr-2 text-slate-400">
                <Search className="w-5 h-5 text-emerald-600" />
              </div>
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search brand, salt, or Hindi symptom (e.g. Telma 40, bukhar, गैस)..."
                className="w-full py-2.5 px-2 text-sm sm:text-base text-slate-900 placeholder-slate-400 focus:outline-none"
              />

              {/* Voice Language Toggle (EN / HI) */}
              <button
                type="button"
                onClick={() => setVoiceLang(voiceLang === 'en-IN' ? 'hi-IN' : 'en-IN')}
                title="Switch voice recognition language between English (India) and Hindi"
                className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-md text-[11px] font-bold text-slate-600 hover:bg-slate-100 border border-slate-200 mr-1 shrink-0"
              >
                <Languages className="w-3.5 h-3.5 text-emerald-600" />
                <span>{voiceLang === 'en-IN' ? 'EN' : 'हिं'}</span>
              </button>

              <button
                type="button"
                onClick={handleToggleVoiceSearch}
                aria-label={isListening ? 'Stop voice listening' : 'Speak medicine name'}
                title={`Speak medicine or symptom in ${voiceLang === 'en-IN' ? 'English (India)' : 'Hindi'}`}
                className={`p-2 rounded-lg transition-colors mr-1 shrink-0 ${
                  isListening
                    ? 'text-white bg-rose-600 animate-pulse'
                    : 'text-slate-500 hover:text-emerald-600 hover:bg-slate-100'
                }`}
              >
                {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                type="submit"
                className="px-4 sm:px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-lg transition-colors shadow-sm shrink-0"
              >
                Find Stock
              </button>
            </div>

            {isListening && (
              <p className="text-xs text-emerald-400 font-medium animate-pulse">
                Listening ({voiceLang === 'en-IN' ? 'English - India' : 'हिन्दी - भारत'})... Speak medicine name or symptom clearly
              </p>
            )}

            {voiceFeedback && (
              <p className="text-xs text-amber-300 bg-slate-800/80 border border-amber-500/30 rounded-lg px-3 py-1.5 inline-block">
                {voiceFeedback}
              </p>
            )}
          </form>

          {/* Bilingual Symptom & Recent Search Quick Chips */}
          <div className="space-y-2 pt-1">
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
              <span className="text-slate-400">Hindi / English Lookup:</span>
              {BILINGUAL_QUICK_PHRASES.map((phrase) => (
                <button
                  type="button"
                  key={phrase.query}
                  onClick={() => onSearch({ query: phrase.query })}
                  className="px-2.5 py-1 rounded-md bg-emerald-950/70 hover:bg-emerald-900 text-emerald-200 transition-colors font-medium border border-emerald-700/50"
                >
                  {phrase.label}
                </button>
              ))}
            </div>

            {recentSearches.length > 0 && (
              <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
                <span className="text-slate-500">Recent:</span>
                {recentSearches.slice(0, 5).map((term) => (
                  <button
                    type="button"
                    key={term}
                    onClick={() => onSearch({ query: term })}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors font-medium border border-slate-700/60"
                  >
                    {term}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Prescription Upload Card & Jan Aushadhi Highlight */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 bg-emerald-900 text-white rounded-xl p-6 relative overflow-hidden flex flex-col justify-between border border-emerald-800">
          <div className="max-w-md space-y-3 z-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Smart Optical Recognition (OCR) + Allergy Check</span>
            </div>
            <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
              Have a doctor&apos;s prescription?
            </h3>
            <p className="text-emerald-100 text-xs sm:text-sm leading-relaxed">
              Upload your prescription to extract medicines, scan for family allergies or duplicate salts, and compare complete basket pricing across licensed pharmacies in {selectedCity}.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 z-10">
            <button
              type="button"
              onClick={() => onNavigate('prescription')}
              className="px-4 py-2.5 bg-white text-emerald-950 font-semibold text-xs sm:text-sm rounded-lg hover:bg-emerald-50 transition-colors flex items-center gap-2 shadow-sm"
            >
              <UploadCloud className="w-4 h-4 text-emerald-700" />
              <span>Upload & Scan Prescription</span>
            </button>
            <span className="text-xs text-emerald-300">
              Encrypted &amp; delete anytime
            </span>
          </div>

          <div className="absolute -right-6 -bottom-6 text-emerald-800/40 pointer-events-none">
            <Stethoscope className="w-48 h-48" />
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-slate-200 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="text-xs font-semibold text-teal-700">
              Pradhan Mantri Bhartiya Janaushadhi
            </div>
            <h3 className="text-lg font-bold text-slate-900">
              Generic Equivalent Savings
            </h3>
            <p className="text-slate-600 text-xs leading-relaxed">
              Discover certified Jan Aushadhi generic alternatives for blood pressure, diabetes, and fever medicines at 50% to 80% lower rates.
            </p>
            <div className="pt-1 text-xs text-slate-500">
              Example: Telmisartan 40mg at <strong className="text-slate-900">₹32</strong> vs branded ₹224
            </div>
          </div>
          <button
            type="button"
            onClick={() => onSearch({ query: 'Jan Aushadhi', janAushadhiOnly: true })}
            className="mt-4 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors flex items-center justify-between"
          >
            <span>Explore Jan Aushadhi Stores</span>
            <ChevronRight className="w-4 h-4 text-teal-700" />
          </button>
        </div>
      </section>

      {/* Quick Action Tiles */}
      <section>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => onSearch({ query: '' })}
            className="p-4 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition-all text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Search className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-900 text-sm">Find Medicine</h4>
            <p className="text-xs text-slate-500 mt-0.5">Check live store stock</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('prescription')}
            className="p-4 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition-all text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <UploadCloud className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-900 text-sm">Upload Rx</h4>
            <p className="text-xs text-slate-500 mt-0.5">Smart OCR extraction</p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('vault')}
            className="p-4 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition-all text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-900 text-sm">Refill Vault</h4>
            <p className="text-xs text-slate-500 mt-0.5">Family allergies &amp; alerts</p>
          </button>

          <button
            type="button"
            onClick={() => onSearch({ query: '', open24x7Only: true })}
            className="p-4 bg-white rounded-xl border border-slate-200 hover:border-emerald-500 hover:shadow-sm transition-all text-left group"
          >
            <div className="w-10 h-10 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center mb-3 group-hover:scale-105 transition-transform">
              <Flame className="w-5 h-5" />
            </div>
            <h4 className="font-semibold text-slate-900 text-sm">24x7 Chemist</h4>
            <p className="text-xs text-slate-500 mt-0.5">Emergency night counter</p>
          </button>
        </div>
      </section>

      {/* Therapeutic Category Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Browse by Therapeutic Category
            </h2>
            <p className="text-xs text-slate-500">
              Discover medicines and verified pharmacy stock across common Indian health conditions
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSearch({ query: '' })}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
          >
            <span>View All</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {categories.map((cat) => {
            const Icon = cat.icon;
            return (
              <button
                type="button"
                key={cat.name}
                onClick={() => onSearch({ query: cat.query })}
                className="p-3 bg-white rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-xs transition-all flex flex-col items-center text-center group"
              >
                <div
                  className={`w-11 h-11 rounded-lg ${cat.bg} ${cat.color} flex items-center justify-center mb-2 group-hover:scale-105 transition-transform`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-slate-800 leading-tight">
                  {cat.name}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Refill Reminders Banner */}
      {refillReminders.length > 0 && (
        <section className="bg-amber-50/70 border border-amber-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                <Clock className="w-5 h-5 text-amber-700" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Upcoming Chronic Refill: {refillReminders[0].medicineName}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Prescription for {refillReminders[0].memberName} is due in{' '}
                  <strong className="text-amber-800">
                    {refillReminders[0].daysRemaining} days
                  </strong>
                  . Check live shelf availability in {selectedCity}.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onSearch({ query: refillReminders[0].medicineName.split(' ')[0] })
                }
                className="px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
              >
                Check Local Stock
              </button>
              <button
                type="button"
                onClick={() => onNavigate('vault')}
                className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 rounded-lg text-xs font-medium hover:bg-amber-100/50 transition-colors"
              >
                Manage Vault
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Commonly Prescribed Medicines Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Commonly Prescribed Medicines
            </h2>
            <p className="text-xs text-slate-500">
              Live stock availability in {selectedLocality}, {selectedCity}
            </p>
          </div>
          <span className="text-xs text-slate-400">
            Click to compare or add to multi-medicine basket
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {medicines.slice(0, 6).map((med) => (
            <div
              key={med.id}
              onClick={() => onSelectMedicine(med)}
              className="bg-white rounded-xl p-4 border border-slate-200 hover:border-emerald-500/80 hover:shadow-sm transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-base leading-snug">
                      {med.brandName}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-1">
                      {med.genericSalt}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                      med.scheduleType === 'Schedule H'
                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                        : med.scheduleType === 'Schedule H1'
                        ? 'bg-rose-50 text-rose-800 border border-rose-200'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {med.scheduleType}
                  </span>
                </div>

                <div className="text-xs text-slate-600 flex items-center gap-2">
                  <span>{med.dosageForm}</span>
                  <span>·</span>
                  <span>{med.packSize}</span>
                  <span>·</span>
                  <span className="truncate">{med.manufacturer}</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs text-slate-400">Avg Chemist Price</span>
                  <div className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                    ₹{med.averagePharmacyPrice}{' '}
                    <span className="text-xs text-slate-400 font-normal line-through">
                      ₹{med.mrp}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddToBasket(med.id);
                    }}
                    className="px-2.5 py-1.5 bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[11px] font-semibold rounded-lg inline-flex items-center gap-1 transition-colors"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>+ Basket</span>
                  </button>
                  <span className="text-xs font-semibold text-emerald-700 flex items-center gap-0.5">
                    <span>Stock</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Verified Pharmacies Near You (City-Scoped) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Verified Pharmacies in {selectedCity}
            </h2>
            <p className="text-xs text-slate-500">
              Inspected drug licence credentials sorted by proximity to {selectedLocality}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSearch({ query: '' })}
            className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
          >
            <span>Compare All ({pharmacies.length})</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {pharmacies.map((pharmacy) => (
            <div
              key={pharmacy.id}
              onClick={() => onSelectPharmacy(pharmacy)}
              className="bg-white rounded-xl p-5 border border-slate-200 hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm leading-snug">
                      {pharmacy.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {pharmacy.locality}, {pharmacy.city}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 bg-emerald-50 text-emerald-800 px-1.5 py-0.5 rounded text-xs font-bold font-mono shrink-0">
                    ★ {pharmacy.rating}
                  </div>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono text-slate-700 font-medium">
                    DL: {pharmacy.dlNumber}
                  </span>
                  <span>·</span>
                  <span className="text-emerald-700 font-medium flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Verified
                  </span>
                </div>

                <div className="text-xs text-slate-600 line-clamp-1">
                  Pharmacist: {pharmacy.pharmacistName}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pharmacy.features.slice(0, 2).map((feat) => (
                    <span
                      key={feat}
                      className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                    >
                      {feat}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="text-slate-500 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-mono">{pharmacy.distanceKm} km away</span>
                </div>

                <span className="text-emerald-700 font-semibold">
                  ~{pharmacy.averageResponseMins}m reply
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Trust & Compliance Features */}
      <section className="bg-slate-100/70 border border-slate-200 rounded-xl p-6">
        <h3 className="font-bold text-slate-900 text-base mb-4 text-center">
          How MediFind India Protects You
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs text-slate-600">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>State Drug Licence Verification</span>
            </div>
            <p className="leading-relaxed">
              Every pharmacy partner holds a validated Form 20/21 retail drug licence issued by the State Drugs Control Administration.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <AlertCircle className="w-4 h-4 text-amber-600" />
              <span>Schedule H &amp; H1 Compliance</span>
            </div>
            <p className="leading-relaxed">
              Critical medicines are strictly flagged. Physical or e-prescription verification is mandated before dispensing.
            </p>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-slate-900 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-blue-600" />
              <span>Zero Markups or Hidden Fees</span>
            </div>
            <p className="leading-relaxed">
              Patients pay standard shelf or discounted counter rates directly to the chemist. Zero commission charged on medicine bills.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
