import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ShoppingBag, CheckCircle2, X } from 'lucide-react';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MedicineBasketModal } from './components/MedicineBasketModal';
import { HomeScreen } from './views/HomeScreen';
import { SearchResultsView } from './views/SearchResultsView';
import { MedicineDetailView } from './views/MedicineDetailView';
import { PharmacyDetailView } from './views/PharmacyDetailView';
import { PrescriptionUploadView } from './views/PrescriptionUploadView';
import { FamilyVaultView } from './views/FamilyVaultView';
import { OrdersHistoryView } from './views/OrdersHistoryView';
import { PharmacyPartnerPortal } from './views/PharmacyPartnerPortal';
import { AdminDashboard } from './views/AdminDashboard';
import { PrivacyAuditView } from './views/PrivacyAuditView';
import { PickupReservationModal } from './views/PickupReservationModal';
import { PharmacyChatModal } from './views/PharmacyChatModal';
import { AuthModal } from './views/AuthModal';

import {
  Medicine,
  Pharmacy,
  Prescription,
  FamilyMember,
  RefillReminder,
  PickupReservation,
  ChatMessage,
  ConsentLog,
  UserProfile,
  StockConfidence,
  BasketItem,
  SearchIntent,
} from './types';

import {
  getStoredUser,
  saveUser,
  getStoredCity,
  saveCity,
  getStoredLocality,
  saveLocality,
  getMedicines,
  getPharmacies,
  savePharmacies,
  getPrescriptions,
  savePrescriptions,
  getFamilyMembers,
  saveFamilyMembers,
  getRefillReminders,
  saveRefillReminders,
  getReservations,
  saveReservations,
  getBasketItems,
  saveBasketItems,
  getChatMessages,
  addChatMessage,
  getConsentLogs,
  addConsentLog,
  getRecentSearches,
  addRecentSearch,
  purgeAllHealthData,
} from './services/storage';

import {
  getCityPharmaciesWithDynamicDistance,
  PharmacyBasketLine,
} from './utils/clinicalSafetyAndBasket';

type AppTab =
  | 'home'
  | 'search'
  | 'prescription'
  | 'medicine_detail'
  | 'pharmacy_detail'
  | 'vault'
  | 'reservations'
  | 'partner'
  | 'admin'
  | 'privacy';

export default function App() {
  // Navigation State
  const [currentTab, setCurrentTab] = useState<AppTab>('home');

  // Location State
  const [selectedCity, setSelectedCityState] = useState<string>(getStoredCity());
  const [selectedLocality, setSelectedLocalityState] = useState<string>(getStoredLocality());

  // Persistent Data State
  const [user, setUser] = useState<UserProfile>(getStoredUser());
  const [medicines] = useState<Medicine[]>(getMedicines());
  const [pharmacies, setPharmacies] = useState<Pharmacy[]>(getPharmacies());
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(getPrescriptions());
  const [familyMembers, setFamilyMembers] = useState<FamilyMember[]>(getFamilyMembers());
  const [refillReminders, setRefillReminders] = useState<RefillReminder[]>(getRefillReminders());
  const [reservations, setReservations] = useState<PickupReservation[]>(getReservations());
  const [basketItems, setBasketItems] = useState<BasketItem[]>(getBasketItems());
  const [consentLogs, setConsentLogs] = useState<ConsentLog[]>(getConsentLogs());
  const [recentSearches, setRecentSearches] = useState<string[]>(getRecentSearches());

  // Clinical Safety Profile Selection
  const [activeFamilyMemberId, setActiveFamilyMemberId] = useState<string>(
    () => getFamilyMembers()[0]?.id || ''
  );

  // Selection / Detail Target State (stored by ID to stay synchronized with live inventory updates)
  const [searchIntent, setSearchIntent] = useState<SearchIntent>({ query: '' });
  const [selectedMedicineId, setSelectedMedicineId] = useState<string | null>(null);
  const [selectedPharmacyId, setSelectedPharmacyId] = useState<string | null>(null);
  const [partnerActivePharmacyId, setPartnerActivePharmacyId] = useState<string>(
    () => getPharmacies()[0]?.id || 'ph-sri-krishna'
  );

  // Modal State
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isBasketOpen, setIsBasketOpen] = useState(false);
  const [isReservationOpen, setIsReservationOpen] = useState(false);
  const [reservationMultiItems, setReservationMultiItems] = useState<
    PharmacyBasketLine[] | undefined
  >(undefined);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [isCallMode, setIsCallMode] = useState(false);
  const [chatTargetPharmacyId, setChatTargetPharmacyId] = useState<string | null>(null);
  const [chatTargetMedicineId, setChatTargetMedicineId] = useState<string | undefined>(undefined);
  const [activeChatMessages, setActiveChatMessages] = useState<ChatMessage[]>([]);

  // Transient Toast Feedback
  const [toast, setToast] = useState<{ message: string; showBasketAction?: boolean } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Race-condition protection refs for simulated pharmacist reply
  const chatTargetPharmacyIdRef = useRef<string | null>(null);
  const chatReplyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    chatTargetPharmacyIdRef.current = chatTargetPharmacyId;
  }, [chatTargetPharmacyId]);

  useEffect(() => {
    return () => {
      if (chatReplyTimerRef.current !== null) {
        window.clearTimeout(chatReplyTimerRef.current);
      }
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Keep activeFamilyMemberId synchronized if family members change
  useEffect(() => {
    if (familyMembers.length === 0) {
      if (activeFamilyMemberId !== '') setActiveFamilyMemberId('');
      return;
    }
    const exists = familyMembers.some((m) => m.id === activeFamilyMemberId);
    if (!exists) {
      setActiveFamilyMemberId(familyMembers[0].id);
    }
  }, [familyMembers, activeFamilyMemberId]);

  // City-scoped pharmacies with dynamically calculated locality distances
  const cityPharmacies = useMemo(
    () => getCityPharmaciesWithDynamicDistance(pharmacies, selectedCity, selectedLocality),
    [pharmacies, selectedCity, selectedLocality]
  );

  // Derived live entities
  const selectedMedicine = useMemo(
    () => medicines.find((m) => m.id === selectedMedicineId) || null,
    [medicines, selectedMedicineId]
  );

  const selectedPharmacy = useMemo(
    () =>
      cityPharmacies.find((p) => p.id === selectedPharmacyId) ||
      pharmacies.find((p) => p.id === selectedPharmacyId) ||
      null,
    [cityPharmacies, pharmacies, selectedPharmacyId]
  );

  const chatTargetPharmacy = useMemo(
    () =>
      cityPharmacies.find((p) => p.id === chatTargetPharmacyId) ||
      pharmacies.find((p) => p.id === chatTargetPharmacyId) ||
      null,
    [cityPharmacies, pharmacies, chatTargetPharmacyId]
  );

  const chatTargetMedicine = useMemo(
    () =>
      chatTargetMedicineId
        ? medicines.find((m) => m.id === chatTargetMedicineId)
        : undefined,
    [medicines, chatTargetMedicineId]
  );

  const partnerCurrentPharmacy = useMemo(
    () => pharmacies.find((p) => p.id === partnerActivePharmacyId) || pharmacies[0],
    [pharmacies, partnerActivePharmacyId]
  );

  const totalBasketCount = useMemo(
    () => basketItems.reduce((sum, item) => sum + item.quantity, 0),
    [basketItems]
  );

  const activeReservationCount = useMemo(
    () => reservations.filter((r) => r.status === 'ready_for_pickup').length,
    [reservations]
  );

  const showToast = (message: string, showBasketAction = false) => {
    setToast({ message, showBasketAction });
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3400);
  };

  // Location Handlers
  const handleSetCity = (city: string) => {
    setSelectedCityState(city);
    saveCity(city);
  };

  const handleSetLocality = (locality: string) => {
    setSelectedLocalityState(locality);
    saveLocality(locality);
  };

  // Navigation Helper
  const navigateToTab = (tab: string) => {
    setCurrentTab(tab as AppTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Search Action
  const handleSearch = (intent: SearchIntent) => {
    const trimmed = intent.query.trim();
    if (trimmed) {
      addRecentSearch(trimmed);
      setRecentSearches(getRecentSearches());
    }
    setSearchIntent({ ...intent });
    navigateToTab('search');
  };

  const handleSelectMedicine = (med: Medicine) => {
    setSelectedMedicineId(med.id);
    navigateToTab('medicine_detail');
  };

  const handleSelectPharmacy = (ph: Pharmacy) => {
    setSelectedPharmacyId(ph.id);
    navigateToTab('pharmacy_detail');
  };

  const handleOpenPharmacyDirections = (pharmacyId: string) => {
    const target = pharmacies.find((p) => p.id === pharmacyId);
    if (target) {
      if (target.city !== selectedCity) {
        handleSetCity(target.city);
        handleSetLocality(target.locality);
      }
      setSelectedPharmacyId(target.id);
      navigateToTab('pharmacy_detail');
    }
  };

  // Multi-Medicine Prescription Basket Handlers
  const handleAddToBasket = (medicineId: string) => {
    const med = medicines.find((m) => m.id === medicineId);
    setBasketItems((prev) => {
      const existing = prev.find((item) => item.medicineId === medicineId);
      const next = existing
        ? prev.map((item) =>
            item.medicineId === medicineId
              ? { ...item, quantity: Math.min(10, item.quantity + 1) }
              : item
          )
        : [...prev, { medicineId, quantity: 1 }];
      saveBasketItems(next);
      return next;
    });
    if (med) {
      showToast(`Added ${med.brandName} to Prescription Basket`, true);
    }
  };

  const handleSendMedicinesToBasket = (medicineIds: string[]) => {
    const uniqueIds = Array.from(new Set(medicineIds.filter(Boolean)));
    if (uniqueIds.length === 0) return;
    setBasketItems((prev) => {
      const next = [...prev];
      uniqueIds.forEach((medId) => {
        const idx = next.findIndex((item) => item.medicineId === medId);
        if (idx === -1) {
          next.push({ medicineId: medId, quantity: 1 });
        }
      });
      saveBasketItems(next);
      return next;
    });
    setIsBasketOpen(true);
  };

  const handleUpdateBasketQuantity = (medicineId: string, quantity: number) => {
    setBasketItems((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((item) => item.medicineId !== medicineId)
          : prev.map((item) =>
              item.medicineId === medicineId
                ? { ...item, quantity: Math.min(10, Math.max(1, quantity)) }
                : item
            );
      saveBasketItems(next);
      return next;
    });
  };

  const handleRemoveBasketItem = (medicineId: string) => {
    setBasketItems((prev) => {
      const next = prev.filter((item) => item.medicineId !== medicineId);
      saveBasketItems(next);
      return next;
    });
  };

  const handleClearBasket = () => {
    setBasketItems([]);
    saveBasketItems([]);
  };

  // Reservation Flow (Single-item & Multi-item Basket)
  const handleOpenReserve = (ph: Pharmacy, med: Medicine) => {
    setSelectedPharmacyId(ph.id);
    setSelectedMedicineId(med.id);
    setReservationMultiItems(undefined);
    setIsReservationOpen(true);
  };

  const handleReserveMultiItem = (pharmacy: Pharmacy, lines: PharmacyBasketLine[]) => {
    setSelectedPharmacyId(pharmacy.id);
    setReservationMultiItems(lines);
    setIsBasketOpen(false);
    setIsReservationOpen(true);
  };

  const handleConfirmReservation = (res: PickupReservation) => {
    const updated = [res, ...reservations];
    setReservations(updated);
    saveReservations(updated);

    // If this was a multi-item basket reservation, remove only the reserved medicines from the basket
    // (preserving any remaining items for a 2-pharmacy split hold).
    if (reservationMultiItems && reservationMultiItems.length > 0) {
      const reservedIds = new Set(res.items.map((item) => item.medicineId));
      setBasketItems((prev) => {
        const remaining = prev.filter((item) => !reservedIds.has(item.medicineId));
        saveBasketItems(remaining);
        return remaining;
      });
    }

    const itemSummary =
      res.items.length > 1
        ? `${res.items.length} medicines (${res.items.map((i) => i.medicineName).join(', ')})`
        : res.items[0]?.medicineName || 'Medicine';

    addConsentLog({
      action: 'pickup_reserved',
      details: `Reserved ${itemSummary} at ${res.pharmacyName} under Token #${res.reservationNumber}`,
      ipMasked: '157.48.xxx.xxx',
      dpdpCompliant: true,
    });
    setConsentLogs(getConsentLogs());
  };

  // Chat / Call Handlers
  const handleOpenChat = (ph: Pharmacy, med?: Medicine) => {
    setChatTargetPharmacyId(ph.id);
    setChatTargetMedicineId(med?.id);
    setIsCallMode(false);
    setActiveChatMessages(getChatMessages(ph.id));
    setIsChatOpen(true);
  };

  const handleOpenCall = (ph: Pharmacy) => {
    setChatTargetPharmacyId(ph.id);
    setChatTargetMedicineId(undefined);
    setIsCallMode(true);
    setIsChatOpen(true);
  };

  const handleSendMessage = (text: string) => {
    if (!chatTargetPharmacy) return;
    const targetPharmacy = chatTargetPharmacy;
    addChatMessage({
      pharmacyId: targetPharmacy.id,
      sender: 'user',
      senderName: user.name,
      text,
      read: true,
    });
    setActiveChatMessages(getChatMessages(targetPharmacy.id));

    if (chatReplyTimerRef.current !== null) {
      window.clearTimeout(chatReplyTimerRef.current);
    }

    // Auto chemist reply simulation guarded against pharmacy switching / unmount
    chatReplyTimerRef.current = window.setTimeout(() => {
      addChatMessage({
        pharmacyId: targetPharmacy.id,
        sender: 'pharmacy',
        senderName: `${targetPharmacy.pharmacistName} (Pharmacist)`,
        text: `Namaste ${user.name.split(' ')[0]}-ji! We verified our shelf at ${targetPharmacy.locality}. Stock is available and we can hold your token at the counter.`,
        read: true,
      });
      if (chatTargetPharmacyIdRef.current === targetPharmacy.id) {
        setActiveChatMessages(getChatMessages(targetPharmacy.id));
      }
      chatReplyTimerRef.current = null;
    }, 900);
  };

  // Prescription Handlers
  const handleSavePrescription = (rx: Prescription) => {
    const updated = [rx, ...prescriptions];
    setPrescriptions(updated);
    savePrescriptions(updated);
    addConsentLog({
      action: 'prescription_uploaded',
      details: `Prescription encrypted and saved for ${rx.patientName}. SHA-256 validated.`,
      ipMasked: '157.48.xxx.xxx',
      dpdpCompliant: true,
    });
    setConsentLogs(getConsentLogs());
  };

  const handleDeletePrescription = (id: string) => {
    const updated = prescriptions.filter((p) => p.id !== id);
    setPrescriptions(updated);
    savePrescriptions(updated);
    addConsentLog({
      action: 'prescription_deleted',
      details: `Prescription #${id} permanently purged upon patient instruction.`,
      ipMasked: '157.48.xxx.xxx',
      dpdpCompliant: true,
    });
    setConsentLogs(getConsentLogs());
  };

  const handleBroadcastInquiry = (rx: Prescription, phIds: string[]) => {
    addConsentLog({
      action: 'prescription_shared',
      details: `Extracted Rx (${rx.extractedMedicines.length} items) shared with ${phIds.length} licensed pharmacies in ${selectedCity} under DPDP consent.`,
      ipMasked: '157.48.xxx.xxx',
      dpdpCompliant: true,
    });
    setConsentLogs(getConsentLogs());
  };

  // Family Vault & Refill Handlers
  const handleSaveFamilyMembers = (mems: FamilyMember[]) => {
    setFamilyMembers(mems);
    saveFamilyMembers(mems);
  };

  const handleSaveRefills = (refs: RefillReminder[]) => {
    setRefillReminders(refs);
    saveRefillReminders(refs);
  };

  // Chemist Partner Live Stock Updates
  const handleUpdatePharmacyStock = (
    pharmacyId: string,
    medicineId: string,
    confidence: StockConfidence,
    quantity: number,
    price: number
  ) => {
    const updatedPharmacies = pharmacies.map((ph) => {
      if (ph.id === pharmacyId) {
        return {
          ...ph,
          stockInventory: {
            ...ph.stockInventory,
            [medicineId]: {
              confidence,
              quantity,
              price,
              lastUpdated: 'Just now',
            },
          },
        };
      }
      return ph;
    });

    setPharmacies(updatedPharmacies);
    savePharmacies(updatedPharmacies);
  };

  const handleUpdateReservationStatus = (
    resId: string,
    status: 'ready_for_pickup' | 'collected' | 'cancelled'
  ) => {
    const updated = reservations.map((r) => (r.id === resId ? { ...r, status } : r));
    setReservations(updated);
    saveReservations(updated);
  };

  const handleCancelReservation = (resId: string) => {
    const target = reservations.find((r) => r.id === resId);
    handleUpdateReservationStatus(resId, 'cancelled');
    if (target) {
      addConsentLog({
        action: 'pickup_reserved',
        details: `Patient cancelled pickup hold Token #${target.reservationNumber} at ${target.pharmacyName}.`,
        ipMasked: '157.48.xxx.xxx',
        dpdpCompliant: true,
      });
      setConsentLogs(getConsentLogs());
      showToast(`Cancelled Token #${target.reservationNumber}`);
    }
  };

  // DPDP Audit Export & Purge Handlers
  const handleLogDataExport = (format: string) => {
    addConsentLog({
      action: 'data_export',
      details: `Patient exported DPDP compliance & prescription audit package (${format}).`,
      ipMasked: '157.48.xxx.xxx',
      dpdpCompliant: true,
    });
    setConsentLogs(getConsentLogs());
  };

  const handlePurgeAll = () => {
    purgeAllHealthData();
    setPrescriptions([]);
    setReservations([]);
    setFamilyMembers([]);
    setRefillReminders([]);
    setBasketItems([]);
    setActiveChatMessages([]);
    setActiveFamilyMemberId('');
    setConsentLogs(getConsentLogs());
    showToast('All health records permanently purged from this device');
  };

  // Auth Logout Handler
  const handleLogout = () => {
    const updated: UserProfile = {
      ...user,
      isLoggedIn: false,
    };
    setUser(updated);
    saveUser(updated);
    showToast('Signed out of MediFind account');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans text-slate-900 selection:bg-emerald-100 selection:text-emerald-900">
      <aside aria-label="Demo notice" className="bg-amber-50 px-4 py-2 text-center text-sm text-amber-950 border-b border-amber-200">
        <strong>DawaSetu demo.</strong> Stock and bookings are simulated. Use fictional details only. Do not use results for medical decisions.
      </aside>
      {/* Universal Header with City/Locality Picker & Basket Trigger */}
      <Header
        currentTab={currentTab}
        setCurrentTab={navigateToTab}
        selectedCity={selectedCity}
        setSelectedCity={handleSetCity}
        selectedLocality={selectedLocality}
        setSelectedLocality={handleSetLocality}
        user={user}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenBasket={() => setIsBasketOpen(true)}
        reservationCount={activeReservationCount}
        basketCount={totalBasketCount}
      />

      {/* Main Dynamic View Area guarded by view-level ErrorBoundary */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8">
        <ErrorBoundary onReset={() => navigateToTab('home')}>
          {currentTab === 'home' && (
            <HomeScreen
              onSearch={handleSearch}
              onSelectMedicine={handleSelectMedicine}
              onSelectPharmacy={handleSelectPharmacy}
              onAddToBasket={handleAddToBasket}
              onNavigate={navigateToTab}
              medicines={medicines}
              pharmacies={cityPharmacies}
              refillReminders={refillReminders}
              selectedCity={selectedCity}
              selectedLocality={selectedLocality}
              recentSearches={recentSearches}
            />
          )}

          {currentTab === 'search' && (
            <SearchResultsView
              searchIntent={searchIntent}
              medicines={medicines}
              pharmacies={cityPharmacies}
              familyMembers={familyMembers}
              activeFamilyMemberId={activeFamilyMemberId}
              onSelectFamilyMember={setActiveFamilyMemberId}
              onSelectMedicine={handleSelectMedicine}
              onSelectPharmacy={handleSelectPharmacy}
              onAddToBasket={handleAddToBasket}
              onOpenChat={handleOpenChat}
              onOpenCall={handleOpenCall}
              onReservePickup={handleOpenReserve}
              onNavigatePrescription={() => navigateToTab('prescription')}
              selectedCity={selectedCity}
              selectedLocality={selectedLocality}
            />
          )}

          {currentTab === 'prescription' && (
            <PrescriptionUploadView
              prescriptions={prescriptions}
              pharmacies={cityPharmacies}
              medicines={medicines}
              familyMembers={familyMembers}
              activeFamilyMemberId={activeFamilyMemberId}
              onSelectFamilyMember={setActiveFamilyMemberId}
              onSavePrescription={handleSavePrescription}
              onDeletePrescription={handleDeletePrescription}
              onBroadcastInquiry={handleBroadcastInquiry}
              onSendMedicinesToBasket={handleSendMedicinesToBasket}
              onNavigateReservations={() => navigateToTab('reservations')}
              selectedCity={selectedCity}
              selectedLocality={selectedLocality}
              userName={user.name}
            />
          )}

          {currentTab === 'medicine_detail' && selectedMedicine && (
            <MedicineDetailView
              medicine={selectedMedicine}
              medicines={medicines}
              pharmacies={cityPharmacies}
              familyMembers={familyMembers}
              activeFamilyMemberId={activeFamilyMemberId}
              onSelectFamilyMember={setActiveFamilyMemberId}
              onBack={() => navigateToTab('search')}
              onSelectMedicine={handleSelectMedicine}
              onSelectPharmacy={handleSelectPharmacy}
              onAddToBasket={handleAddToBasket}
              onReservePickup={handleOpenReserve}
              onOpenChat={handleOpenChat}
              onOpenCall={handleOpenCall}
              selectedCity={selectedCity}
              selectedLocality={selectedLocality}
            />
          )}

          {currentTab === 'pharmacy_detail' && selectedPharmacy && (
            <PharmacyDetailView
              pharmacy={selectedPharmacy}
              medicines={medicines}
              onBack={() => navigateToTab('search')}
              onSelectMedicine={handleSelectMedicine}
              onAddToBasket={handleAddToBasket}
              onReservePickup={handleOpenReserve}
              onOpenChat={handleOpenChat}
              onOpenCall={handleOpenCall}
              selectedCity={selectedCity}
              selectedLocality={selectedLocality}
            />
          )}

          {currentTab === 'vault' && (
            <FamilyVaultView
              familyMembers={familyMembers}
              refillReminders={refillReminders}
              medicines={medicines}
              onSaveFamilyMembers={handleSaveFamilyMembers}
              onSaveRefills={handleSaveRefills}
              onSearchMedicine={(q) => handleSearch({ query: q })}
              onSendMedicinesToBasket={handleSendMedicinesToBasket}
            />
          )}

          {currentTab === 'reservations' && (
            <OrdersHistoryView
              reservations={reservations}
              onOpenPharmacyDirections={handleOpenPharmacyDirections}
              onCancelReservation={handleCancelReservation}
              onNavigateHome={() => navigateToTab('search')}
            />
          )}

          {currentTab === 'partner' && partnerCurrentPharmacy && (
            <PharmacyPartnerPortal
              pharmacy={partnerCurrentPharmacy}
              pharmacies={pharmacies}
              medicines={medicines}
              reservations={reservations}
              onUpdatePharmacyStock={handleUpdatePharmacyStock}
              onUpdateReservationStatus={handleUpdateReservationStatus}
              onSwitchPharmacy={(id) => setPartnerActivePharmacyId(id)}
            />
          )}

          {currentTab === 'admin' && (
            <AdminDashboard
              pharmacies={pharmacies}
              medicines={medicines}
              logs={consentLogs}
            />
          )}

          {currentTab === 'privacy' && (
            <PrivacyAuditView
              logs={consentLogs}
              prescriptions={prescriptions}
              userName={user.name}
              onLogDataExport={handleLogDataExport}
              onPurgeData={handlePurgeAll}
            />
          )}
        </ErrorBoundary>
      </main>

      {/* Universal Footer with Legal & Emergency Helplines */}
      <Footer onNavigate={navigateToTab} />

      {/* Transient Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-16 md:bottom-6 right-4 z-40 max-w-sm bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl border border-slate-700 flex items-center gap-3 text-xs"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="font-medium leading-snug">{toast.message}</span>
          {toast.showBasketAction && (
            <button
              onClick={() => {
                setToast(null);
                setIsBasketOpen(true);
              }}
              className="ml-1 px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-semibold shrink-0 transition-colors cursor-pointer"
            >
              View Basket ({totalBasketCount})
            </button>
          )}
          <button
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Mobile Fixed Quick Bottom Nav Bar */}
      <div className="md:hidden sticky bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-2 flex items-center justify-around text-[10px] font-medium text-slate-600">
        <button
          onClick={() => navigateToTab('home')}
          className={`flex flex-col items-center gap-0.5 px-2 py-0.5 ${
            currentTab === 'home' ? 'text-emerald-700 font-bold' : ''
          }`}
        >
          <span>Home</span>
        </button>
        <button
          onClick={() => navigateToTab('search')}
          className={`flex flex-col items-center gap-0.5 px-2 py-0.5 ${
            currentTab === 'search' ? 'text-emerald-700 font-bold' : ''
          }`}
        >
          <span>Find Med</span>
        </button>
        <button
          onClick={() => navigateToTab('prescription')}
          className={`flex flex-col items-center gap-0.5 px-2 py-0.5 ${
            currentTab === 'prescription' ? 'text-emerald-700 font-bold' : ''
          }`}
        >
          <span>Upload Rx</span>
        </button>
        <button
          onClick={() => setIsBasketOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2 py-0.5 text-emerald-800 font-semibold"
        >
          <span className="inline-flex items-center gap-1">
            <ShoppingBag className="w-3 h-3" />
            Basket{totalBasketCount > 0 ? ` (${totalBasketCount})` : ''}
          </span>
        </button>
        <button
          onClick={() => navigateToTab('vault')}
          className={`flex flex-col items-center gap-0.5 px-2 py-0.5 ${
            currentTab === 'vault' ? 'text-emerald-700 font-bold' : ''
          }`}
        >
          <span>Vault</span>
        </button>
        <button
          onClick={() => navigateToTab('reservations')}
          className={`flex flex-col items-center gap-0.5 px-2 py-0.5 ${
            currentTab === 'reservations' ? 'text-emerald-700 font-bold' : ''
          }`}
        >
          <span>Pickups ({activeReservationCount})</span>
        </button>
      </div>

      {/* Multi-Medicine Prescription Basket & Split-Pharmacy Drawer */}
      <MedicineBasketModal
        isOpen={isBasketOpen}
        onClose={() => setIsBasketOpen(false)}
        basketItems={basketItems}
        medicines={medicines}
        cityPharmacies={cityPharmacies}
        familyMembers={familyMembers}
        activeFamilyMemberId={activeFamilyMemberId}
        onSelectFamilyMember={setActiveFamilyMemberId}
        onUpdateQuantity={handleUpdateBasketQuantity}
        onRemoveItem={handleRemoveBasketItem}
        onClearBasket={handleClearBasket}
        onReserveMultiItem={handleReserveMultiItem}
        selectedCity={selectedCity}
        selectedLocality={selectedLocality}
      />

      {/* Counter Pickup Reservation Modal (Single-Item & Multi-Item) */}
      {selectedPharmacy && (selectedMedicine || (reservationMultiItems && reservationMultiItems.length > 0)) && (
        <PickupReservationModal
          pharmacy={selectedPharmacy}
          medicine={reservationMultiItems ? null : selectedMedicine}
          multiItems={reservationMultiItems}
          allMedicines={medicines}
          familyMembers={familyMembers}
          activeFamilyMemberId={activeFamilyMemberId}
          user={user}
          isOpen={isReservationOpen}
          onClose={() => {
            setIsReservationOpen(false);
            setReservationMultiItems(undefined);
          }}
          onConfirmReservation={handleConfirmReservation}
          onViewReservations={() => {
            setIsReservationOpen(false);
            setReservationMultiItems(undefined);
            navigateToTab('reservations');
          }}
        />
      )}

      {/* Pharmacy Direct Chat & Call Modal */}
      {chatTargetPharmacy && (
        <PharmacyChatModal
          pharmacy={chatTargetPharmacy}
          medicine={chatTargetMedicine}
          isOpen={isChatOpen}
          onClose={() => setIsChatOpen(false)}
          isCallMode={isCallMode}
          messages={activeChatMessages}
          onSendMessage={handleSendMessage}
        />
      )}

      {/* Authentication & Patient Profile Modal */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        user={user}
        onLoginSuccess={(updated) => {
          setUser(updated);
          saveUser(updated);
          showToast(`Signed in as ${updated.name}`);
        }}
        onLogout={handleLogout}
      />
    </div>
  );
}
