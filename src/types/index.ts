export type ScheduleType = 'OTC' | 'Schedule H' | 'Schedule H1' | 'Schedule X';

export type StockConfidence = 'confirmed_stock' | 'likely_stock' | 'awaiting_reply' | 'out_of_stock';

export type PharmacyType = 'Independent Chemist' | 'Jan Aushadhi Kendra' | 'Chain Partner' | '24x7 Hospital Chemist';

export interface Medicine {
  id: string;
  brandName: string;
  genericSalt: string;
  strength: string;
  dosageForm: 'Tablet' | 'Capsule' | 'Syrup' | 'Injection' | 'Inhaler' | 'Ointment' | 'Drops';
  packSize: string;
  manufacturer: string;
  scheduleType: ScheduleType;
  prescriptionRequired: boolean;
  mrp: number;
  averagePharmacyPrice: number;
  category:
    | 'Diabetes'
    | 'Cardiology / BP'
    | 'Thyroid'
    | 'Antibiotics'
    | 'Fever & Pain'
    | 'Child Care'
    | 'Elder Care'
    | 'Gastro & Acidity'
    | 'Wellness & Vitamins';
  therapeuticClass: string;
  uses: string[];
  sideEffects: string[];
  precautions: string;
  cdscoNotice: string;
  genericAlternativeId?: string;
  isJanAushadhiAvailable?: boolean;
  janAushadhiPrice?: number;
}

export interface Pharmacy {
  id: string;
  name: string;
  type: PharmacyType;
  dlNumber: string; // Drug Licence Number e.g. KA-B2-2023-88914
  address: string;
  locality: string;
  city: string;
  pincode: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  distanceKm: number;
  rating: number;
  totalReviews: number;
  openTime: string;
  closeTime: string;
  isOpenNow: boolean;
  phone: string;
  pharmacistName: string;
  verified: boolean;
  pickupAvailable: boolean;
  deliveryAvailable: boolean;
  homeDeliveryRadiusKm: number;
  averageResponseMins: number;
  features: string[];
  stockInventory: Record<
    string,
    {
      confidence: StockConfidence;
      quantity: number;
      price: number;
      lastUpdated: string;
    }
  >;
}

export interface BasketItem {
  medicineId: string;
  quantity: number;
}

export interface SearchIntent {
  query: string;
  open24x7Only?: boolean;
  janAushadhiOnly?: boolean;
}

export interface ClinicalSafetyWarning {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  type: 'allergy_conflict' | 'duplicate_salt' | 'schedule_caution';
  title: string;
  message: string;
  affectedMedicines: string[];
  memberName?: string;
}

export interface PrescriptionExtractedItem {
  id: string;
  name: string;
  strength: string;
  frequency: string;
  duration: string;
  dosageForm: string;
  scheduleType: ScheduleType;
  confidence: number;
  matchedMedicineId?: string;
}

export interface Prescription {
  id: string;
  patientId: string;
  patientName: string;
  doctorName: string;
  hospitalOrClinic: string;
  uploadedAt: string;
  imageUrl?: string;
  extractedMedicines: PrescriptionExtractedItem[];
  status: 'draft' | 'ocr_reviewed' | 'inquiry_sent' | 'archived';
  sharedWithPharmacyIds: string[];
  encryptedHash: string;
  consentGranted: boolean;
  diagnosisNotes?: string;
}

export interface FamilyMember {
  id: string;
  name: string;
  relation: 'Self' | 'Mother' | 'Father' | 'Spouse' | 'Child' | 'Grandparent';
  age: number;
  gender: 'Female' | 'Male' | 'Other';
  chronicConditions: string[];
  allergies: string[];
  activeMedicines: {
    medicineId: string;
    medicineName: string;
    dosage: string;
    schedule: string;
    timing: string;
    startedOn: string;
  }[];
}

export interface RefillReminder {
  id: string;
  medicineId: string;
  medicineName: string;
  memberName: string;
  dosagePack: string;
  refillCycleDays: number;
  lastOrderedDate: string;
  nextRefillDate: string;
  daysRemaining: number;
  autoCheckStock: boolean;
  whatsappAlerts: boolean;
}

export interface PickupReservation {
  id: string;
  reservationNumber: string;
  pharmacyId: string;
  pharmacyName: string;
  pharmacyAddress: string;
  pharmacyPhone: string;
  pharmacyDlNumber?: string;
  items: {
    medicineId: string;
    medicineName: string;
    packSize: string;
    quantity: number;
    unitPrice: number;
  }[];
  totalAmount: number;
  reservedAt: string;
  expiresAt: string;
  status: 'active' | 'ready_for_pickup' | 'collected' | 'cancelled';
  qrToken: string;
  customerName: string;
  customerPhone: string;
  prescriptionRequired: boolean;
}

export interface ChatMessage {
  id: string;
  pharmacyId: string;
  sender: 'user' | 'pharmacy';
  senderName: string;
  text: string;
  timestamp: string;
  isPrescriptionSnippet?: boolean;
  read?: boolean;
}

export interface ConsentLog {
  id: string;
  action:
    | 'prescription_uploaded'
    | 'prescription_shared'
    | 'prescription_deleted'
    | 'pickup_reserved'
    | 'pharmacy_inquiry'
    | 'data_export';
  timestamp: string;
  details: string;
  ipMasked: string;
  dpdpCompliant: boolean;
}

export interface UserProfile {
  id: string;
  name: string;
  phone: string;
  city: string;
  locality: string;
  pincode: string;
  savedAddresses: {
    label: string;
    address: string;
  }[];
  isLoggedIn: boolean;
}
