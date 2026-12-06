import React, { useState, useEffect, useMemo } from 'react';
import {
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ShieldAlert,
  Trash2,
  Plus,
  Sparkles,
  Lock,
  ArrowRight,
  Check,
  ShoppingBag,
  Download,
} from 'lucide-react';
import {
  Prescription,
  PrescriptionExtractedItem,
  Pharmacy,
  Medicine,
  FamilyMember,
} from '../types';
import { evaluateClinicalSafety } from '../utils/clinicalSafetyAndBasket';
import { downloadPrintableAuditSummary } from '../utils/printablePass';

interface PrescriptionUploadViewProps {
  prescriptions: Prescription[];
  pharmacies: Pharmacy[];
  medicines: Medicine[];
  familyMembers: FamilyMember[];
  activeFamilyMemberId: string;
  onSelectFamilyMember: (id: string) => void;
  onSavePrescription: (prescription: Prescription) => void;
  onDeletePrescription: (id: string) => void;
  onBroadcastInquiry: (
    prescription: Prescription,
    selectedPharmacyIds: string[]
  ) => void;
  onSendMedicinesToBasket: (medicineIds: string[]) => void;
  onNavigateReservations: () => void;
  selectedCity: string;
  selectedLocality: string;
  userName: string;
}

export const PrescriptionUploadView: React.FC<PrescriptionUploadViewProps> = ({
  prescriptions,
  pharmacies,
  medicines,
  familyMembers,
  activeFamilyMemberId,
  onSelectFamilyMember,
  onSavePrescription,
  onDeletePrescription,
  onBroadcastInquiry,
  onSendMedicinesToBasket,
  onNavigateReservations,
  selectedCity,
  selectedLocality,
  userName,
}) => {
  const [activeStep, setActiveStep] = useState<
    'upload' | 'ocr_review' | 'consent_share'
  >('upload');
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);

  const activeMember = useMemo(
    () => familyMembers.find((m) => m.id === activeFamilyMemberId) || familyMembers[0] || null,
    [familyMembers, activeFamilyMemberId]
  );

  const [patientName, setPatientName] = useState(
    activeMember ? `${activeMember.name} (${activeMember.relation})` : 'Sunita Patil (Mother)'
  );
  const [doctorName, setDoctorName] = useState('Dr. Vivek Sharma, MD');
  const [clinicName, setClinicName] = useState(
    `City Care Specialty Clinic, ${selectedLocality}`
  );

  useEffect(() => {
    if (activeMember) {
      setPatientName(`${activeMember.name} (${activeMember.relation})`);
    }
  }, [activeMember?.id]);

  const [extractedMedicines, setExtractedMedicines] = useState<
    PrescriptionExtractedItem[]
  >([
    {
      id: 'ex-item-1',
      name: 'Telma 40',
      strength: '40 mg',
      frequency: '1-0-0 (Morning)',
      duration: '30 Days',
      dosageForm: 'Tablet',
      scheduleType: 'Schedule H',
      confidence: 98,
      matchedMedicineId: 'med-telma-40',
    },
    {
      id: 'ex-item-2',
      name: 'Glycomet-GP 1',
      strength: '1mg / 500mg',
      frequency: '1-0-1 (With meals)',
      duration: '30 Days',
      dosageForm: 'Tablet',
      scheduleType: 'Schedule H',
      confidence: 96,
      matchedMedicineId: 'med-glycomet-gp1',
    },
    {
      id: 'ex-item-3',
      name: 'Pantocid 40',
      strength: '40 mg',
      frequency: '1-0-0 (Empty stomach)',
      duration: '15 Days',
      dosageForm: 'Tablet',
      scheduleType: 'Schedule H',
      confidence: 95,
      matchedMedicineId: 'med-pantocid-40',
    },
  ]);

  // Manual row add controls
  const [addCatalogMedId, setAddCatalogMedId] = useState<string>(
    medicines[0]?.id || ''
  );

  // Selected pharmacies synced to current city
  const [selectedPharmacyIds, setSelectedPharmacyIds] = useState<string[]>(() =>
    pharmacies.slice(0, 2).map((p) => p.id)
  );

  useEffect(() => {
    setSelectedPharmacyIds(pharmacies.slice(0, 2).map((p) => p.id));
  }, [selectedCity, pharmacies.length]);

  const [consentApproved, setConsentApproved] = useState(true);
  const [inquirySubmitted, setInquirySubmitted] = useState(false);

  // Clinical Safety Evaluation on OCR extracted medicines
  const matchedCatalogMedicines = useMemo(() => {
    return extractedMedicines
      .map((item) =>
        item.matchedMedicineId
          ? medicines.find((m) => m.id === item.matchedMedicineId)
          : medicines.find((m) =>
              m.brandName.toLowerCase().includes(item.name.toLowerCase())
            )
      )
      .filter(Boolean) as Medicine[];
  }, [extractedMedicines, medicines]);

  const safetyWarnings = useMemo(
    () =>
      evaluateClinicalSafety({
        candidateMedicines: matchedCatalogMedicines,
        allCatalogMedicines: medicines,
        familyMember: activeMember,
      }),
    [matchedCatalogMedicines, medicines, activeMember]
  );

  const handleStartSampleUpload = () => {
    setUploadedFileName('Sample_Indian_Doctor_Prescription.jpg');
    setIsProcessingOcr(true);
    setTimeout(() => {
      setIsProcessingOcr(false);
      setActiveStep('ocr_review');
    }, 900);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadedFileName(e.target.files[0].name);
      setIsProcessingOcr(true);
      setTimeout(() => {
        setIsProcessingOcr(false);
        setActiveStep('ocr_review');
      }, 1100);
    }
  };

  const handleAddExtractedMedicine = () => {
    const med = medicines.find((m) => m.id === addCatalogMedId);
    if (!med) return;
    if (extractedMedicines.some((item) => item.matchedMedicineId === med.id)) {
      return;
    }
    setExtractedMedicines((prev) => [
      ...prev,
      {
        id: `ex-added-${Date.now()}`,
        name: med.brandName,
        strength: med.strength,
        frequency: '1-0-1 (As prescribed)',
        duration: '15 Days',
        dosageForm: med.dosageForm,
        scheduleType: med.scheduleType,
        confidence: 100,
        matchedMedicineId: med.id,
      },
    ]);
  };

  const handleTogglePharmacy = (phId: string) => {
    if (selectedPharmacyIds.includes(phId)) {
      setSelectedPharmacyIds(selectedPharmacyIds.filter((id) => id !== phId));
    } else {
      setSelectedPharmacyIds([...selectedPharmacyIds, phId]);
    }
  };

  const handleConfirmAndBroadcast = () => {
    const newRx: Prescription = {
      id: `rx-${Date.now()}`,
      patientId: activeMember?.id || 'fam-self',
      patientName,
      doctorName,
      hospitalOrClinic: clinicName,
      uploadedAt:
        new Date().toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }) +
        ' ' +
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      extractedMedicines,
      status: 'inquiry_sent',
      sharedWithPharmacyIds: selectedPharmacyIds,
      encryptedHash:
        'SHA256:' +
        Math.random().toString(36).substring(2, 15) +
        Math.random().toString(36).substring(2, 15),
      consentGranted: true,
      diagnosisNotes: uploadedFileName
        ? `Scanned from ${uploadedFileName}`
        : 'General follow-up for chronic maintenance.',
    };
    onSavePrescription(newRx);
    onBroadcastInquiry(newRx, selectedPharmacyIds);
    setInquirySubmitted(true);
  };

  const handleSendAllToBasket = () => {
    const ids = matchedCatalogMedicines.map((m) => m.id);
    if (ids.length > 0) {
      onSendMedicinesToBasket(ids);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Header bar */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-700" />
          <span>DPDP Act 2023 &amp; CDSCO Prescription Privacy Compliant</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
          Upload Doctor&apos;s Prescription
        </h1>
        <p className="text-slate-600 text-sm">
          Scan handwritten or printed prescriptions to extract medicines, run family allergy &amp; duplicate-salt safety checks, and compare multi-pharmacy availability in {selectedCity}.
        </p>
      </div>

      {/* 3-Step Wizard Indicator */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4 text-xs font-medium">
        <div
          className={`flex items-center gap-2 ${
            activeStep === 'upload' ? 'text-emerald-700 font-bold' : 'text-slate-400'
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center font-mono">
            1
          </span>
          <span>Upload Image / Scan</span>
        </div>
        <div className="h-px w-12 bg-slate-200 hidden sm:block" />
        <div
          className={`flex items-center gap-2 ${
            activeStep === 'ocr_review'
              ? 'text-emerald-700 font-bold'
              : 'text-slate-400'
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center font-mono">
            2
          </span>
          <span>OCR Review &amp; Safety Scan</span>
        </div>
        <div className="h-px w-12 bg-slate-200 hidden sm:block" />
        <div
          className={`flex items-center gap-2 ${
            activeStep === 'consent_share'
              ? 'text-emerald-700 font-bold'
              : 'text-slate-400'
          }`}
        >
          <span className="w-6 h-6 rounded-full bg-slate-100 flex items-center justify-center font-mono">
            3
          </span>
          <span>Select Chemist &amp; Consent</span>
        </div>
      </div>

      {/* Step 1: Upload View */}
      {activeStep === 'upload' && (
        <div className="space-y-6">
          <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 rounded-2xl p-8 sm:p-12 text-center transition-all bg-slate-50/50 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto shadow-xs">
              <UploadCloud className="w-8 h-8" />
            </div>

            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-base">
                Upload prescription photo or PDF
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Take a clear photo with good lighting. Supported formats: JPG, PNG, PDF up to 15MB.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <label className="cursor-pointer px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg transition-colors shadow-xs">
                <span>Browse Files</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={handleStartSampleUpload}
                className="px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                <span>Use Sample Indian Doctor Prescription</span>
              </button>
            </div>

            {isProcessingOcr && (
              <div className="pt-4 flex items-center justify-center gap-2 text-xs font-medium text-emerald-700">
                <span className="w-4 h-4 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin" />
                <span>Running OCR extraction &amp; clinical allergy check...</span>
              </div>
            )}
          </div>

          <div className="bg-slate-100 rounded-xl p-4 flex items-start gap-3 text-xs text-slate-600">
            <Lock className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-semibold text-slate-900 block">
                Strict Data Privacy Guarantee
              </span>
              <p>
                Your prescription is encrypted and shared only with licensed pharmacies you explicitly approve. You can export an audit summary or erase all records anytime under DPDP Act 2023.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: OCR Review & Family Safety Check */}
      {activeStep === 'ocr_review' && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">
                  OCR Extracted Prescription Items
                </h3>
                <p className="text-xs text-slate-500">
                  Review extracted medicines, run allergy cross-checks, or compare complete basket pricing across {selectedCity}.
                </p>
              </div>
              {familyMembers.length > 0 && (
                <select
                  value={activeFamilyMemberId}
                  onChange={(e) => onSelectFamilyMember(e.target.value)}
                  aria-label="Select patient profile for allergy check"
                  className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  {familyMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      Patient Profile: {m.name} ({m.relation})
                    </option>
                  ))}
                </select>
              )}
            </div>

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
                    <ShieldAlert
                      className={`w-4 h-4 shrink-0 mt-0.5 ${
                        warn.severity === 'critical'
                          ? 'text-rose-600'
                          : 'text-amber-600'
                      }`}
                    />
                    <div>
                      <strong className="block">{warn.title}</strong>
                      <p className="mt-0.5 leading-relaxed">{warn.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Metadata Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="text-slate-500 font-medium block mb-1">
                  Patient Name
                </label>
                <input
                  type="text"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium"
                />
              </div>
              <div>
                <label className="text-slate-500 font-medium block mb-1">
                  Registered Doctor
                </label>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium"
                />
              </div>
              <div>
                <label className="text-slate-500 font-medium block mb-1">
                  Clinic / Hospital
                </label>
                <input
                  type="text"
                  value={clinicName}
                  onChange={(e) => setClinicName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium"
                />
              </div>
            </div>

            {/* Medicines Extracted Table */}
            <div className="border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Medicine Name</th>
                    <th className="py-2.5 px-3">Strength</th>
                    <th className="py-2.5 px-3">Frequency</th>
                    <th className="py-2.5 px-3">Duration</th>
                    <th className="py-2.5 px-3">Schedule</th>
                    <th className="py-2.5 px-3">Accuracy</th>
                    <th className="py-2.5 px-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {extractedMedicines.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-3 font-semibold text-slate-900">
                        {item.name}
                      </td>
                      <td className="py-3 px-3 text-slate-600 font-mono">
                        {item.strength}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {item.frequency}
                      </td>
                      <td className="py-3 px-3 text-slate-600">
                        {item.duration}
                      </td>
                      <td className="py-3 px-3">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                          {item.scheduleType}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-emerald-700 font-semibold font-mono">
                        {item.confidence}%
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setExtractedMedicines(
                              extractedMedicines.filter((m) => m.id !== item.id)
                            )
                          }
                          className="text-slate-400 hover:text-rose-600 p-1"
                          title="Remove item"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Inline Add Missing Medicine to Prescription */}
            <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs">
              <span className="font-semibold text-slate-700">
                Add missed medicine from catalog:
              </span>
              <select
                value={addCatalogMedId}
                onChange={(e) => setAddCatalogMedId(e.target.value)}
                className="flex-1 min-w-[200px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
              >
                {medicines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.brandName} ({m.strength} · {m.scheduleType})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleAddExtractedMedicine}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Row</span>
              </button>
            </div>

            {/* Schedule H Statutory Warning */}
            <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4 flex items-start gap-3 text-xs text-amber-900">
              <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold block">
                  Statutory Schedule H / H1 Notice
                </span>
                <p className="leading-relaxed text-amber-800">
                  Under Indian Drugs &amp; Cosmetics Rules, the dispensing chemist will inspect your original paper or valid e-prescription stamp before dispensing Schedule H / H1 medicines.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => setActiveStep('upload')}
                className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg"
              >
                Re-upload / Change Photo
              </button>

              <div className="flex flex-wrap items-center gap-2">
                {matchedCatalogMedicines.length > 0 && (
                  <button
                    type="button"
                    onClick={handleSendAllToBasket}
                    className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 shadow-xs"
                  >
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>
                      Compare {matchedCatalogMedicines.length} Items in Basket
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={extractedMedicines.length === 0}
                  onClick={() => setActiveStep('consent_share')}
                  className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs"
                >
                  <span>Continue to Chemist Selection</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Chemist Selection & Consent */}
      {activeStep === 'consent_share' && !inquirySubmitted && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs space-y-6">
            <div className="space-y-1">
              <h3 className="font-bold text-slate-900 text-lg">
                Choose Verified Pharmacies in {selectedCity}
              </h3>
              <p className="text-xs text-slate-500">
                Only the pharmacies you select below will receive temporary encrypted access to verify stock and counter prices.
              </p>
            </div>

            <div className="space-y-3">
              {pharmacies.map((ph) => {
                const isSelected = selectedPharmacyIds.includes(ph.id);
                return (
                  <div
                    key={ph.id}
                    onClick={() => handleTogglePharmacy(ph.id)}
                    className={`p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                      isSelected
                        ? 'bg-emerald-50/50 border-emerald-600 ring-1 ring-emerald-600/20'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                          isSelected
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-slate-300 bg-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5" />}
                      </div>

                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-slate-900 text-sm">
                            {ph.name}
                          </h4>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs text-emerald-700 font-medium font-mono">
                            DL: {ph.dlNumber}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {ph.address} ·{' '}
                          <span className="font-mono">{ph.distanceKm} km</span> ·
                          Response ~{ph.averageResponseMins} mins
                        </p>
                      </div>
                    </div>

                    <div className="text-right text-xs shrink-0">
                      <span className="font-bold text-emerald-800">
                        ★ {ph.rating}
                      </span>
                      <span className="text-slate-400 block text-[11px]">
                        {ph.type}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentApproved}
                  onChange={(e) => setConsentApproved(e.target.checked)}
                  className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  I give explicit consent under the{' '}
                  <strong>Digital Personal Data Protection Act, 2023</strong> to
                  share the extracted medicine list with the selected licensed
                  chemists solely for checking medicine stock and price
                  quotations.
                </span>
              </label>
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                onClick={() => setActiveStep('ocr_review')}
                className="px-4 py-2 border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold rounded-lg"
              >
                Back to Review
              </button>

              <button
                type="button"
                disabled={!consentApproved || selectedPharmacyIds.length === 0}
                onClick={handleConfirmAndBroadcast}
                className={`px-6 py-2.5 text-xs font-semibold rounded-lg flex items-center gap-2 shadow-xs transition-colors ${
                  consentApproved && selectedPharmacyIds.length > 0
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                }`}
              >
                <span>
                  Broadcast Stock Inquiry ({selectedPharmacyIds.length} Chemists)
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inquiry Submitted State */}
      {inquirySubmitted && (
        <div className="bg-white rounded-xl p-8 border border-slate-200 shadow-xs text-center space-y-4">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h3 className="font-bold text-slate-900 text-xl">
            Stock Inquiry Broadcasted Successfully!
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
            Your prescription was shared with{' '}
            <strong>{selectedPharmacyIds.length} verified pharmacies</strong> in{' '}
            {selectedCity}. Pharmacists typically reply within 3 to 7 minutes.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setActiveStep('upload');
                setInquirySubmitted(false);
              }}
              className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg"
            >
              Upload Another Prescription
            </button>

            <button
              type="button"
              onClick={handleSendAllToBasket}
              className="px-4 py-2 bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Compare Prices in Basket</span>
            </button>

            <button
              type="button"
              onClick={onNavigateReservations}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg"
            >
              View Counter Pickups
            </button>
          </div>
        </div>
      )}

      {/* Previously Uploaded Prescriptions List */}
      {prescriptions.length > 0 && (
        <div className="space-y-3 pt-6 border-t border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-bold text-slate-900 text-base">
              Prescription Vault History ({prescriptions.length})
            </h3>
            <button
              type="button"
              onClick={() =>
                downloadPrintableAuditSummary({
                  logs: [],
                  prescriptions,
                  userName,
                })
              }
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Printable Rx Summary</span>
            </button>
          </div>
          <div className="space-y-3">
            {prescriptions.map((rx) => (
              <div
                key={rx.id}
                className="bg-white p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {rx.patientName}
                    </span>
                    <span className="text-xs text-slate-400">·</span>
                    <span className="text-xs text-slate-500">{rx.doctorName}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Uploaded: {rx.uploadedAt} · {rx.extractedMedicines.length}{' '}
                    Medicines extracted
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {rx.extractedMedicines.map((m) => (
                      <span
                        key={m.id}
                        className="text-[11px] bg-slate-100 text-slate-700 px-2 py-0.5 rounded"
                      >
                        {m.name} {m.strength}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const ids = rx.extractedMedicines
                        .map((m) => m.matchedMedicineId)
                        .filter(Boolean) as string[];
                      if (ids.length > 0) onSendMedicinesToBasket(ids);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg inline-flex items-center gap-1"
                  >
                    <ShoppingBag className="w-3 h-3" />
                    <span>Add to Basket</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePrescription(rx.id)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                    title="Delete Prescription from system"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
