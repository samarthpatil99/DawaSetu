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
  BasketItem,
} from '../types';
import {
  MOCK_MEDICINES,
  MOCK_PHARMACIES,
  MOCK_FAMILY_MEMBERS,
  MOCK_REFILL_REMINDERS,
  SAMPLE_PRESCRIPTIONS,
} from '../data/mockData';

const SCHEMA_VERSION = '2.0';

const STORAGE_KEYS = {
  SCHEMA: 'medifind_schema_version',
  USER: 'medifind_user',
  CITY: 'medifind_selected_city',
  LOCALITY: 'medifind_selected_locality',
  MEDICINES: 'medifind_medicines',
  PHARMACIES: 'medifind_pharmacies',
  PRESCRIPTIONS: 'medifind_prescriptions',
  FAMILY: 'medifind_family_vault',
  REFILLS: 'medifind_refill_reminders',
  RESERVATIONS: 'medifind_reservations',
  CHATS: 'medifind_chats',
  CONSENT_LOGS: 'medifind_consent_logs',
  RECENT_SEARCHES: 'medifind_recent_searches',
  BASKET: 'medifind_medicine_basket',
};

const DEFAULT_USER: UserProfile = {
  id: 'usr-samarth',
  name: 'Samarth Patil',
  phone: '+91 98765 43210',
  city: 'Bengaluru',
  locality: 'Indiranagar',
  pincode: '560038',
  savedAddresses: [
    { label: 'Home', address: '#42, 6th Cross, 100 Feet Rd, Indiranagar, Bengaluru 560038' },
    { label: 'Parents', address: 'Plot 18, 4th Block, Koramangala, Bengaluru 560034' },
  ],
  isLoggedIn: true,
};

const DEFAULT_RESERVATIONS: PickupReservation[] = [
  {
    id: 'res-8841',
    reservationNumber: 'MF-RES-8841',
    pharmacyId: 'ph-sri-krishna',
    pharmacyName: 'Sri Krishna Medicos & Surgical Stores',
    pharmacyAddress: '#142, 100 Feet Road, Near HAL 2nd Stage, Indiranagar',
    pharmacyPhone: '+91 98450 12891',
    pharmacyDlNumber: 'KA-B2-2021-99201',
    items: [
      { medicineId: 'med-telma-40', medicineName: 'Telma 40 (Strip of 15)', packSize: 'Strip of 15', quantity: 2, unitPrice: 198 },
      { medicineId: 'med-glycomet-gp1', medicineName: 'Glycomet-GP 1 (Strip of 15)', packSize: 'Strip of 15', quantity: 2, unitPrice: 130 },
    ],
    totalAmount: 656,
    reservedAt: '2026-10-13 11:30 AM',
    expiresAt: 'Held for 4 Hours from reservation time',
    status: 'ready_for_pickup',
    qrToken: 'MF-TOKEN-8841-SKM-IND',
    customerName: 'Samarth Patil',
    customerPhone: '+91 98765 43210',
    prescriptionRequired: true,
  },
];

const DEFAULT_CHATS: ChatMessage[] = [
  {
    id: 'msg-1',
    pharmacyId: 'ph-sri-krishna',
    sender: 'user',
    senderName: 'Samarth Patil',
    text: 'Hello, do you have Telma 40 strip of 15 tablets in stock right now?',
    timestamp: '11:15 AM',
  },
  {
    id: 'msg-2',
    pharmacyId: 'ph-sri-krishna',
    sender: 'pharmacy',
    senderName: 'R. K. Raghavan (Pharmacist)',
    text: 'Namaste Samarth-ji! Yes, we have 45 strips of fresh Glenmark batch in stock. Exp: 08/2028. Price ₹198 per strip. You can reserve for pickup anytime.',
    timestamp: '11:18 AM',
  },
];

const DEFAULT_CONSENT_LOGS: ConsentLog[] = [
  {
    id: 'log-1',
    action: 'pickup_reserved',
    timestamp: '2026-10-13 11:30:15',
    details: 'Reserved 4 strips at Sri Krishna Medicos. Patient phone +91 98765 43210 masked for merchant.',
    ipMasked: '157.48.xxx.xxx (Bengaluru, KA)',
    dpdpCompliant: true,
  },
  {
    id: 'log-2',
    action: 'prescription_shared',
    timestamp: '2026-10-10 11:25:00',
    details: 'User consented to share encrypted Rx with 2 licensed pharmacies within 2.5 km.',
    ipMasked: '157.48.xxx.xxx (Bengaluru, KA)',
    dpdpCompliant: true,
  },
];

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

function safeWriteJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode exceptions gracefully
  }
}

function ensureCatalogUpgraded(): void {
  try {
    const currentVersion = localStorage.getItem(STORAGE_KEYS.SCHEMA);
    if (currentVersion !== SCHEMA_VERSION) {
      // Merge newly added multi-city pharmacies and medicines while preserving user stock edits
      const existingPharmacies = safeReadJson<Pharmacy[]>(STORAGE_KEYS.PHARMACIES, []);
      const existingById = new Map(existingPharmacies.map((p) => [p.id, p]));
      const mergedPharmacies: Pharmacy[] = MOCK_PHARMACIES.map((seedPh) => {
        const prev = existingById.get(seedPh.id);
        if (!prev) return seedPh;
        return {
          ...seedPh,
          stockInventory: {
            ...seedPh.stockInventory,
            ...prev.stockInventory,
          },
        };
      });
      safeWriteJson(STORAGE_KEYS.PHARMACIES, mergedPharmacies);
      safeWriteJson(STORAGE_KEYS.MEDICINES, MOCK_MEDICINES);
      localStorage.setItem(STORAGE_KEYS.SCHEMA, SCHEMA_VERSION);
    }
  } catch {
    // Safe no-op if storage unavailable
  }
}

ensureCatalogUpgraded();

export const getStoredUser = (): UserProfile => safeReadJson(STORAGE_KEYS.USER, DEFAULT_USER);
export const saveUser = (user: UserProfile) => safeWriteJson(STORAGE_KEYS.USER, user);

export const getStoredCity = (): string => {
  try {
    return localStorage.getItem(STORAGE_KEYS.CITY) || 'Bengaluru';
  } catch {
    return 'Bengaluru';
  }
};

export const saveCity = (city: string) => {
  try {
    localStorage.setItem(STORAGE_KEYS.CITY, city);
  } catch {
    // Ignore
  }
};

export const getStoredLocality = (): string => {
  try {
    return localStorage.getItem(STORAGE_KEYS.LOCALITY) || 'Indiranagar';
  } catch {
    return 'Indiranagar';
  }
};

export const saveLocality = (locality: string) => {
  try {
    localStorage.setItem(STORAGE_KEYS.LOCALITY, locality);
  } catch {
    // Ignore
  }
};

export const getMedicines = (): Medicine[] => safeReadJson(STORAGE_KEYS.MEDICINES, MOCK_MEDICINES);

export const getPharmacies = (): Pharmacy[] => {
  const stored = safeReadJson<Pharmacy[]>(STORAGE_KEYS.PHARMACIES, MOCK_PHARMACIES);
  // Ensure every pharmacy carries valid coordinates even if loaded from an older snapshot
  return stored.map((ph) => {
    if (ph.coordinates && typeof ph.coordinates.lat === 'number' && typeof ph.coordinates.lng === 'number') {
      return ph;
    }
    const seedMatch = MOCK_PHARMACIES.find((s) => s.id === ph.id);
    return {
      ...ph,
      coordinates: seedMatch?.coordinates || { lat: 12.9716, lng: 77.5946 },
    };
  });
};

export const savePharmacies = (pharmacies: Pharmacy[]) => safeWriteJson(STORAGE_KEYS.PHARMACIES, pharmacies);

export const getPrescriptions = (): Prescription[] => safeReadJson(STORAGE_KEYS.PRESCRIPTIONS, SAMPLE_PRESCRIPTIONS);
export const savePrescriptions = (prescriptions: Prescription[]) => safeWriteJson(STORAGE_KEYS.PRESCRIPTIONS, prescriptions);

export const getFamilyMembers = (): FamilyMember[] => safeReadJson(STORAGE_KEYS.FAMILY, MOCK_FAMILY_MEMBERS);
export const saveFamilyMembers = (members: FamilyMember[]) => safeWriteJson(STORAGE_KEYS.FAMILY, members);

export const getRefillReminders = (): RefillReminder[] => safeReadJson(STORAGE_KEYS.REFILLS, MOCK_REFILL_REMINDERS);
export const saveRefillReminders = (reminders: RefillReminder[]) => safeWriteJson(STORAGE_KEYS.REFILLS, reminders);

export const getReservations = (): PickupReservation[] => safeReadJson(STORAGE_KEYS.RESERVATIONS, DEFAULT_RESERVATIONS);
export const saveReservations = (reservations: PickupReservation[]) => safeWriteJson(STORAGE_KEYS.RESERVATIONS, reservations);

export const getBasketItems = (): BasketItem[] => safeReadJson(STORAGE_KEYS.BASKET, []);
export const saveBasketItems = (items: BasketItem[]) => safeWriteJson(STORAGE_KEYS.BASKET, items);

export const getChatMessages = (pharmacyId?: string): ChatMessage[] => {
  const all = safeReadJson<ChatMessage[]>(STORAGE_KEYS.CHATS, DEFAULT_CHATS);
  if (!pharmacyId) return all;
  return all.filter((c) => c.pharmacyId === pharmacyId);
};

export const addChatMessage = (msg: Omit<ChatMessage, 'id' | 'timestamp'>) => {
  const all = getChatMessages();
  const newMsg: ChatMessage = {
    ...msg,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  };
  const updated = [...all, newMsg];
  safeWriteJson(STORAGE_KEYS.CHATS, updated);
  return newMsg;
};

export const getConsentLogs = (): ConsentLog[] => safeReadJson(STORAGE_KEYS.CONSENT_LOGS, DEFAULT_CONSENT_LOGS);

export const addConsentLog = (log: Omit<ConsentLog, 'id' | 'timestamp'>) => {
  const all = getConsentLogs();
  const newLog: ConsentLog = {
    ...log,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toLocaleString('en-IN'),
  };
  const updated = [newLog, ...all];
  safeWriteJson(STORAGE_KEYS.CONSENT_LOGS, updated);
  return newLog;
};

export const getRecentSearches = (): string[] =>
  safeReadJson(STORAGE_KEYS.RECENT_SEARCHES, ['Telma 40', 'Dolo 650', 'Glycomet-GP 1', 'Augmentin 625 Duo', 'Eltroxin 100mcg']);

export const addRecentSearch = (query: string) => {
  const trimmed = query.trim();
  if (!trimmed) return;
  const list = getRecentSearches().filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
  const updated = [trimmed, ...list].slice(0, 8);
  safeWriteJson(STORAGE_KEYS.RECENT_SEARCHES, updated);
};

export const purgeAllHealthData = () => {
  try {
    localStorage.setItem(STORAGE_KEYS.PRESCRIPTIONS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.FAMILY, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.REFILLS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.RESERVATIONS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.CHATS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.BASKET, JSON.stringify([]));
  } catch {
    // Ignore
  }
  addConsentLog({
    action: 'prescription_deleted',
    details: 'Complete patient data purge requested by user under DPDP Act 2023 Sec 12.',
    ipMasked: '157.48.xxx.xxx',
    dpdpCompliant: true,
  });
};
