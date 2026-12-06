import React, { useState, useMemo } from 'react';
import {
  Clock,
  Plus,
  Heart,
  Trash2,
  Bell,
  ShieldAlert,
  ShoppingBag,
  UserPlus,
  CheckCircle2,
} from 'lucide-react';
import { FamilyMember, RefillReminder, Medicine } from '../types';
import { evaluateClinicalSafety } from '../utils/clinicalSafetyAndBasket';

interface FamilyVaultViewProps {
  familyMembers: FamilyMember[];
  refillReminders: RefillReminder[];
  medicines: Medicine[];
  onSaveFamilyMembers: (members: FamilyMember[]) => void;
  onSaveRefills: (reminders: RefillReminder[]) => void;
  onSearchMedicine: (query: string) => void;
  onSendMedicinesToBasket: (medicineIds: string[]) => void;
}

export const FamilyVaultView: React.FC<FamilyVaultViewProps> = ({
  familyMembers,
  refillReminders,
  medicines,
  onSaveFamilyMembers,
  onSaveRefills,
  onSearchMedicine,
  onSendMedicinesToBasket,
}) => {
  const [selectedMemberId, setSelectedMemberId] = useState<string>(
    familyMembers[0]?.id || ''
  );
  const [showAddMedicineModal, setShowAddMedicineModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);

  // Add Medicine form
  const [newMedName, setNewMedName] = useState('');
  const [newMedDosage, setNewMedDosage] = useState('');
  const [newMedSchedule, setNewMedSchedule] = useState('1-0-1 (Morning & Night)');
  const [newMedTiming, setNewMedTiming] = useState('After meals');

  // Add Member form
  const [memberName, setMemberName] = useState('');
  const [memberRelation, setMemberRelation] =
    useState<FamilyMember['relation']>('Mother');
  const [memberAge, setMemberAge] = useState<number>(55);
  const [memberGender, setMemberGender] =
    useState<FamilyMember['gender']>('Female');
  const [memberConditions, setMemberConditions] = useState('');
  const [memberAllergies, setMemberAllergies] = useState('');

  // Quick Allergy add
  const [newAllergyText, setNewAllergyText] = useState('');

  const activeMember = useMemo(
    () =>
      familyMembers.find((m) => m.id === selectedMemberId) ||
      familyMembers[0] ||
      null,
    [familyMembers, selectedMemberId]
  );

  // Evaluate active regimen safety for the currently selected member
  const regimenWarnings = useMemo(() => {
    if (!activeMember) return [];
    const memberCatalogMeds = activeMember.activeMedicines
      .map(
        (am) =>
          medicines.find((m) => m.id === am.medicineId) ||
          medicines.find((m) =>
            m.brandName.toLowerCase().includes(am.medicineName.toLowerCase())
          )
      )
      .filter(Boolean) as Medicine[];

    return evaluateClinicalSafety({
      candidateMedicines: memberCatalogMeds,
      allCatalogMedicines: medicines,
      familyMember: activeMember,
    });
  }, [activeMember, medicines]);

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!memberName.trim()) return;
    const newMember: FamilyMember = {
      id: `fam-${Date.now()}`,
      name: memberName.trim(),
      relation: memberRelation,
      age: Math.max(1, Number(memberAge) || 30),
      gender: memberGender,
      chronicConditions: memberConditions
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      allergies: memberAllergies
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      activeMedicines: [],
    };
    const updated = [...familyMembers, newMember];
    onSaveFamilyMembers(updated);
    setSelectedMemberId(newMember.id);
    setShowAddMemberModal(false);
    setMemberName('');
    setMemberConditions('');
    setMemberAllergies('');
  };

  const handleAddAllergy = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeMember || !newAllergyText.trim()) return;
    const cleaned = newAllergyText.trim();
    const updated = familyMembers.map((m) => {
      if (m.id !== activeMember.id) return m;
      const existing = m.allergies.filter(
        (a) => a.toLowerCase() !== 'none declared'
      );
      if (existing.some((a) => a.toLowerCase() === cleaned.toLowerCase())) {
        return m;
      }
      return { ...m, allergies: [...existing, cleaned] };
    });
    onSaveFamilyMembers(updated);
    setNewAllergyText('');
  };

  const handleRemoveAllergy = (memberId: string, allergy: string) => {
    const updated = familyMembers.map((m) => {
      if (m.id !== memberId) return m;
      return { ...m, allergies: m.allergies.filter((a) => a !== allergy) };
    });
    onSaveFamilyMembers(updated);
  };

  const handleAddMedicine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMedName.trim() || !activeMember) return;

    const matchedCatalog = medicines.find((m) =>
      m.brandName.toLowerCase().includes(newMedName.trim().toLowerCase())
    );

    const updatedMembers = familyMembers.map((member) => {
      if (member.id === activeMember.id) {
        return {
          ...member,
          activeMedicines: [
            ...member.activeMedicines,
            {
              medicineId: matchedCatalog?.id || `med-custom-${Date.now()}`,
              medicineName: matchedCatalog?.brandName || newMedName.trim(),
              dosage: newMedDosage || matchedCatalog?.strength || 'As advised',
              schedule: newMedSchedule,
              timing: newMedTiming,
              startedOn: new Date().toISOString().split('T')[0],
            },
          ],
        };
      }
      return member;
    });

    onSaveFamilyMembers(updatedMembers);
    setShowAddMedicineModal(false);
    setNewMedName('');
    setNewMedDosage('');
  };

  const handleRemoveMedicine = (memberId: string, index: number) => {
    const updated = familyMembers.map((m) => {
      if (m.id === memberId) {
        const copy = [...m.activeMedicines];
        copy.splice(index, 1);
        return { ...m, activeMedicines: copy };
      }
      return m;
    });
    onSaveFamilyMembers(updated);
  };

  const handleToggleWhatsApp = (refillId: string) => {
    const updated = refillReminders.map((r) =>
      r.id === refillId ? { ...r, whatsappAlerts: !r.whatsappAlerts } : r
    );
    onSaveRefills(updated);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200 mb-1">
            <Heart className="w-3.5 h-3.5 text-emerald-600" />
            <span>Family Health Vault &amp; Allergy Safety Engine</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Family Medicine Vault &amp; Refills
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track allergies, chronic prescriptions, and monthly refills for your family — MediFind automatically flags drug allergy and duplicate-salt conflicts.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAddMemberModal(true)}
          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 shadow-xs self-start sm:self-auto"
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add Family Member</span>
        </button>
      </div>

      {/* Refill Reminders Widget Strip */}
      {refillReminders.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Active Chronic Refill Schedules ({refillReminders.length})</span>
            </h3>
            <span className="text-xs text-slate-500">
              Automated stock checks 5 days prior
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {refillReminders.map((refill) => (
              <div
                key={refill.id}
                className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs flex flex-col justify-between space-y-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700">
                      {refill.memberName}
                    </span>
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                        refill.daysRemaining <= 5
                          ? 'bg-rose-50 text-rose-800 border border-rose-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {refill.daysRemaining} Days Left
                    </span>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {refill.medicineName}
                  </h4>
                  <p className="text-xs text-slate-500">{refill.dosagePack}</p>
                  <p className="text-[11px] text-slate-400">
                    Next Due: {refill.nextRefillDate}
                  </p>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                  <button
                    type="button"
                    onClick={() => handleToggleWhatsApp(refill.id)}
                    className={`flex items-center gap-1.5 text-[11px] font-medium transition-colors ${
                      refill.whatsappAlerts ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    <Bell className="w-3.5 h-3.5" />
                    <span>Alerts {refill.whatsappAlerts ? 'ON' : 'OFF'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onSearchMedicine(refill.medicineName.split(' ')[0])
                    }
                    className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 font-semibold rounded text-xs transition-colors"
                  >
                    Check Stock
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Family Member Tabs & Regimen Viewer (Safe Empty State if Purged) */}
      {familyMembers.length === 0 || !activeMember ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <UserPlus className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="font-bold text-slate-900 text-base">
              No family profiles saved yet
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Add yourself or your parents to store drug allergies and daily medications for automated safety cross-checks during medicine searches.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddMemberModal(true)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create First Family Profile</span>
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2 overflow-x-auto">
            {familyMembers.map((member) => (
              <button
                type="button"
                key={member.id}
                onClick={() => setSelectedMemberId(member.id)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                  member.id === activeMember.id
                    ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:bg-slate-200/60'
                }`}
              >
                <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-[11px]">
                  {member.name.charAt(0)}
                </span>
                <span>
                  {member.name} ({member.relation})
                </span>
              </button>
            ))}
          </div>

          <div className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-slate-900">
                  {activeMember.name}
                </h3>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span>{activeMember.relation}</span>
                  <span>·</span>
                  <span>{activeMember.age} Years Old</span>
                  <span>·</span>
                  <span>{activeMember.gender}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeMember.chronicConditions.map((cond) => (
                  <span
                    key={cond}
                    className="text-xs bg-slate-100 text-slate-800 px-2.5 py-1 rounded font-medium"
                  >
                    {cond}
                  </span>
                ))}
                {activeMember.allergies.map((alg) => (
                  <span
                    key={alg}
                    className="text-xs bg-rose-50 text-rose-800 px-2.5 py-1 rounded font-medium border border-rose-200 inline-flex items-center gap-1.5"
                  >
                    <span>Allergy: {alg}</span>
                    {alg.toLowerCase() !== 'none declared' && (
                      <button
                        type="button"
                        onClick={() => handleRemoveAllergy(activeMember.id, alg)}
                        aria-label={`Remove allergy ${alg}`}
                        className="text-rose-500 hover:text-rose-800 font-bold"
                      >
                        ×
                      </button>
                    )}
                  </span>
                ))}
              </div>
            </div>

            {/* Quick Allergy Tag Adder */}
            <form
              onSubmit={handleAddAllergy}
              className="flex flex-wrap items-center gap-2 text-xs bg-slate-50 p-3 rounded-xl border border-slate-200"
            >
              <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
              <span className="font-semibold text-slate-700">
                Declared Drug Allergy:
              </span>
              <input
                type="text"
                value={newAllergyText}
                onChange={(e) => setNewAllergyText(e.target.value)}
                placeholder="e.g. Penicillin, Sulfa drugs, Ibuprofen..."
                className="flex-1 min-w-[180px] px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-900"
              />
              <button
                type="submit"
                disabled={!newAllergyText.trim()}
                className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white font-semibold rounded-lg"
              >
                Add Allergy Tag
              </button>
            </form>

            {/* Regimen Clinical Audit Banner */}
            {regimenWarnings.length > 0 ? (
              <div className="space-y-2">
                {regimenWarnings.map((warn) => (
                  <div
                    key={warn.id}
                    className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-950 flex items-start gap-2.5"
                  >
                    <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block">{warn.title}</strong>
                      <p className="mt-0.5">{warn.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>
                  Current daily regimen passed automated allergy and duplicate-salt safety check.
                </span>
              </div>
            )}

            {/* Daily Regimen Medicines */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-bold text-slate-900 text-sm">
                  Active Daily Prescriptions ({activeMember.activeMedicines.length})
                </h4>
                <div className="flex items-center gap-2">
                  {activeMember.activeMedicines.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const matchedIds = activeMember.activeMedicines
                          .map((am) => am.medicineId)
                          .filter((id) => medicines.some((m) => m.id === id));
                        if (matchedIds.length > 0) {
                          onSendMedicinesToBasket(matchedIds);
                        }
                      }}
                      className="px-3 py-1.5 bg-teal-700 hover:bg-teal-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>Refill All in Basket</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAddMedicineModal(true)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Medicine</span>
                  </button>
                </div>
              </div>

              {activeMember.activeMedicines.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl">
                  No active daily medicines recorded for {activeMember.name} yet.
                </div>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
                  {activeMember.activeMedicines.map((med, index) => (
                    <div
                      key={`${med.medicineId}-${index}`}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900 text-sm">
                            {med.medicineName}
                          </span>
                          <span className="text-xs font-mono text-slate-500">
                            ({med.dosage})
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <span>
                            Schedule: <strong>{med.schedule}</strong>
                          </span>
                          <span>·</span>
                          <span>Timing: {med.timing}</span>
                          <span>·</span>
                          <span className="text-slate-400">
                            Started: {med.startedOn}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            onSearchMedicine(med.medicineName.split(' ')[0])
                          }
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-lg transition-colors"
                        >
                          Find Stock Nearby
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleRemoveMedicine(activeMember.id, index)
                          }
                          aria-label={`Remove ${med.medicineName}`}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Medicine Modal */}
      {showAddMedicineModal && activeMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddMedicineModal(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">
              Add Medicine for {activeMember.name}
            </h3>

            <form onSubmit={handleAddMedicine} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Medicine Brand / Name
                </label>
                <input
                  type="text"
                  required
                  list="catalog-medicine-suggestions"
                  placeholder="e.g. Telma 40 or Augmentin 625 Duo"
                  value={newMedName}
                  onChange={(e) => setNewMedName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs"
                />
                <datalist id="catalog-medicine-suggestions">
                  {medicines.map((m) => (
                    <option key={m.id} value={m.brandName} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Strength / Dosage
                </label>
                <input
                  type="text"
                  placeholder="e.g. 40mg or 500mg"
                  value={newMedDosage}
                  onChange={(e) => setNewMedDosage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Daily Schedule
                  </label>
                  <select
                    value={newMedSchedule}
                    onChange={(e) => setNewMedSchedule(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs"
                  >
                    <option value="1-0-0 (Morning)">1-0-0 (Morning)</option>
                    <option value="0-1-0 (Afternoon)">0-1-0 (Afternoon)</option>
                    <option value="0-0-1 (Night)">0-0-1 (Night)</option>
                    <option value="1-0-1 (Morning & Night)">1-0-1 (BD)</option>
                    <option value="1-1-1 (Thrice daily)">1-1-1 (TDS)</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Timing
                  </label>
                  <input
                    type="text"
                    value={newMedTiming}
                    onChange={(e) => setNewMedTiming(e.target.value)}
                    placeholder="e.g. After food"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 text-xs"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMedicineModal(false)}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg"
                >
                  Save to Vault
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Family Member Modal */}
      {showAddMemberModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddMemberModal(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <h3 className="font-bold text-slate-900 text-base">
              Add Family Profile
            </h3>
            <form onSubmit={handleAddMember} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="e.g. Meera Patil"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Relation
                  </label>
                  <select
                    value={memberRelation}
                    onChange={(e) =>
                      setMemberRelation(
                        e.target.value as FamilyMember['relation']
                      )
                    }
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value="Self">Self</option>
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Child">Child</option>
                    <option value="Grandparent">Grandparent</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={115}
                    value={memberAge}
                    onChange={(e) => setMemberAge(Number(e.target.value))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">
                    Gender
                  </label>
                  <select
                    value={memberGender}
                    onChange={(e) =>
                      setMemberGender(e.target.value as FamilyMember['gender'])
                    }
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                  >
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Chronic Conditions (comma separated)
                </label>
                <input
                  type="text"
                  value={memberConditions}
                  onChange={(e) => setMemberConditions(e.target.value)}
                  placeholder="e.g. Hypertension, Type 2 Diabetes"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">
                  Known Drug Allergies (comma separated)
                </label>
                <input
                  type="text"
                  value={memberAllergies}
                  onChange={(e) => setMemberAllergies(e.target.value)}
                  placeholder="e.g. Penicillin, Sulfa drugs"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddMemberModal(false)}
                  className="px-3.5 py-2 border border-slate-200 rounded-lg text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg"
                >
                  Create Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
