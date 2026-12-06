import {
  Medicine,
  Pharmacy,
  FamilyMember,
  BasketItem,
  ClinicalSafetyWarning,
} from '../types';
import { LOCALITY_COORDINATES } from '../data/mockData';
import { computeHaversineKm } from './pharmacyRouting';

// Clinical cross-reactivity map between patient allergy tags and active pharmaceutical salts/classes
const ALLERGY_CONFLICT_RULES: Array<{
  allergyKeywords: string[];
  saltOrClassKeywords: string[];
  severity: 'critical' | 'warning';
  reason: string;
}> = [
  {
    allergyKeywords: ['penicillin', 'amoxicillin', 'beta-lactam', 'augmentin'],
    saltOrClassKeywords: ['amoxicillin', 'penicillin', 'clavulanate', 'ampicillin', 'beta-lactam'],
    severity: 'critical',
    reason: 'Beta-lactam / Penicillin class antibiotic carries severe anaphylaxis risk for patients with declared penicillin sensitivity.',
  },
  {
    allergyKeywords: ['sulfa', 'sulfonamide', 'sulfonylurea'],
    saltOrClassKeywords: ['glimepiride', 'sulfonylurea', 'sulfamethoxazole', 'glibenclamide'],
    severity: 'warning',
    reason: 'Contains a sulfonylurea component (Glimepiride). Verify cross-sensitivity with prescribing doctor for patients with declared sulfa drug allergy.',
  },
  {
    allergyKeywords: ['paracetamol', 'acetaminophen'],
    saltOrClassKeywords: ['paracetamol', 'acetaminophen'],
    severity: 'critical',
    reason: 'Direct match with declared Paracetamol / Acetaminophen sensitivity.',
  },
  {
    allergyKeywords: ['nsaid', 'aspirin', 'ibuprofen'],
    saltOrClassKeywords: ['ibuprofen', 'diclofenac', 'aspirin', 'aceclofenac'],
    severity: 'critical',
    reason: 'NSAID sensitivity alert — consult physician before dispensing.',
  },
];

// Canonical active molecule extractors for duplicate-salt detection
const CANONICAL_SALTS: Array<{ key: string; label: string; patterns: string[] }> = [
  { key: 'paracetamol', label: 'Paracetamol / Acetaminophen', patterns: ['paracetamol', 'acetaminophen'] },
  { key: 'telmisartan', label: 'Telmisartan', patterns: ['telmisartan'] },
  { key: 'pantoprazole', label: 'Pantoprazole', patterns: ['pantoprazole'] },
  { key: 'metformin', label: 'Metformin', patterns: ['metformin'] },
  { key: 'glimepiride', label: 'Glimepiride', patterns: ['glimepiride'] },
  { key: 'amoxicillin', label: 'Amoxicillin', patterns: ['amoxicillin'] },
  { key: 'thyroxine', label: 'Thyroxine Sodium', patterns: ['thyroxine', 'levothyroxine'] },
  { key: 'montelukast', label: 'Montelukast', patterns: ['montelukast'] },
  { key: 'levocetirizine', label: 'Levocetirizine', patterns: ['levocetirizine'] },
  { key: 'calcium', label: 'Calcium Carbonate', patterns: ['calcium carbonate'] },
];

export function extractCanonicalSalts(medicine: Medicine): Array<{ key: string; label: string }> {
  const haystack = `${medicine.genericSalt} ${medicine.brandName}`.toLowerCase();
  return CANONICAL_SALTS.filter((salt) =>
    salt.patterns.some((p) => haystack.includes(p))
  ).map(({ key, label }) => ({ key, label }));
}

/**
 * Evaluates a list of candidate medicines (single medicine, basket, or OCR Rx)
 * against an optional FamilyMember's declared allergies and active daily regimen,
 * plus detects duplicate active salts within the candidate list itself.
 */
export function evaluateClinicalSafety(options: {
  candidateMedicines: Medicine[];
  allCatalogMedicines: Medicine[];
  familyMember?: FamilyMember | null;
}): ClinicalSafetyWarning[] {
  const { candidateMedicines, allCatalogMedicines, familyMember } = options;
  const warnings: ClinicalSafetyWarning[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (w: ClinicalSafetyWarning) => {
    if (!seenIds.has(w.id)) {
      seenIds.add(w.id);
      warnings.push(w);
    }
  };

  // 1. Allergy cross-check against selected FamilyMember
  if (familyMember && familyMember.allergies.length > 0) {
    const normalizedAllergies = familyMember.allergies
      .map((a) => a.toLowerCase().trim())
      .filter((a) => a && a !== 'none' && a !== 'none declared');

    for (const med of candidateMedicines) {
      const medCorpus = `${med.brandName} ${med.genericSalt} ${med.therapeuticClass} ${med.precautions}`.toLowerCase();

      for (const rule of ALLERGY_CONFLICT_RULES) {
        const memberHasAllergy = normalizedAllergies.some((alg) =>
          rule.allergyKeywords.some((kw) => alg.includes(kw))
        );
        const medMatchesRule = rule.saltOrClassKeywords.some((kw) =>
          medCorpus.includes(kw)
        );

        if (memberHasAllergy && medMatchesRule) {
          pushUnique({
            id: `allergy-${familyMember.id}-${med.id}-${rule.allergyKeywords[0]}`,
            severity: rule.severity,
            type: 'allergy_conflict',
            title: `Allergy Alert for ${familyMember.name} (${familyMember.relation})`,
            message: `${med.brandName} (${med.genericSalt}): ${rule.reason}`,
            affectedMedicines: [med.brandName],
            memberName: familyMember.name,
          });
        }
      }
    }
  }

  // 2. Duplicate active salt detection across candidateMedicines AND active family regimen
  const saltBuckets = new Map<string, { label: string; sources: Array<{ name: string; sourceType: 'candidate' | 'regimen' }> }>();

  for (const med of candidateMedicines) {
    for (const salt of extractCanonicalSalts(med)) {
      const bucket = saltBuckets.get(salt.key) || { label: salt.label, sources: [] };
      if (!bucket.sources.some((s) => s.name === med.brandName && s.sourceType === 'candidate')) {
        bucket.sources.push({ name: med.brandName, sourceType: 'candidate' });
      }
      saltBuckets.set(salt.key, bucket);
    }
  }

  if (familyMember) {
    for (const active of familyMember.activeMedicines) {
      const catalogMatch =
        allCatalogMedicines.find((m) => m.id === active.medicineId) ||
        allCatalogMedicines.find((m) =>
          m.brandName.toLowerCase().includes(active.medicineName.toLowerCase())
        );

      if (catalogMatch) {
        for (const salt of extractCanonicalSalts(catalogMatch)) {
          const bucket = saltBuckets.get(salt.key);
          if (bucket) {
            // Only flag regimen overlap if a *different* brand contains the same salt
            const differentCandidate = bucket.sources.some(
              (s) => s.sourceType === 'candidate' && s.name.toLowerCase() !== catalogMatch.brandName.toLowerCase()
            );
            if (differentCandidate) {
              bucket.sources.push({
                name: `${active.medicineName} (Active in ${familyMember.name}'s Vault)`,
                sourceType: 'regimen',
              });
            }
          }
        }
      }
    }
  }

  for (const [saltKey, bucket] of saltBuckets.entries()) {
    const candidateNames = bucket.sources
      .filter((s) => s.sourceType === 'candidate')
      .map((s) => s.name);
    const regimenNames = bucket.sources
      .filter((s) => s.sourceType === 'regimen')
      .map((s) => s.name);

    if (candidateNames.length >= 2 || (candidateNames.length >= 1 && regimenNames.length >= 1)) {
      const allInvolved = [...candidateNames, ...regimenNames];
      pushUnique({
        id: `dup-salt-${saltKey}-${allInvolved.join('|')}`,
        severity: 'warning',
        type: 'duplicate_salt',
        title: `Duplicate Active Salt Detected: ${bucket.label}`,
        message: `${allInvolved.join(' + ')} share the same active ingredient (${bucket.label}). Taking both simultaneously can cause accidental therapeutic duplication or overdose.`,
        affectedMedicines: allInvolved,
        memberName: familyMember?.name,
      });
    }
  }

  return warnings;
}

/**
 * Computes real Haversine distance (km) from the user's selected locality to each
 * pharmacy and returns pharmacies filtered for the selected city, sorted by distance.
 */
export function getCityPharmaciesWithDynamicDistance(
  pharmacies: Pharmacy[],
  selectedCity: string,
  selectedLocality: string
): Pharmacy[] {
  const localityOrigin = LOCALITY_COORDINATES[selectedLocality];
  const cityFiltered = pharmacies.filter(
    (ph) => ph.city.toLowerCase() === selectedCity.toLowerCase()
  );
  const pool = cityFiltered.length > 0 ? cityFiltered : pharmacies;

  return pool
    .map((ph) => {
      if (!localityOrigin || !ph.coordinates) return ph;
      const straightKm = computeHaversineKm(localityOrigin, ph.coordinates);
      // Apply mild urban road winding factor (~1.18x), keeping minimum 0.4 km
      const adjustedKm = Math.max(0.4, Number((straightKm * 1.18).toFixed(1)));
      return {
        ...ph,
        distanceKm: adjustedKm,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export interface PharmacyBasketLine {
  medicine: Medicine;
  quantity: number;
  inStock: boolean;
  confidence: string;
  unitPrice: number;
  lineTotal: number;
  mrpTotal: number;
}

export interface SingleStoreFulfillmentOption {
  pharmacy: Pharmacy;
  matchedCount: number;
  totalRequestedCount: number;
  coveragePercent: number;
  isCompleteMatch: boolean;
  totalPrice: number;
  totalMrp: number;
  savingsAmount: number;
  lines: PharmacyBasketLine[];
  missingMedicines: Medicine[];
}

export interface SplitStoreFulfillmentPlan {
  primaryPharmacy: Pharmacy;
  secondaryPharmacy: Pharmacy;
  primaryItems: PharmacyBasketLine[];
  secondaryItems: PharmacyBasketLine[];
  coveredCount: number;
  totalRequestedCount: number;
  totalSplitPrice: number;
  totalMrp: number;
  savingsAmount: number;
  reason: string;
}

export interface BasketComparisonResult {
  singleStoreOptions: SingleStoreFulfillmentOption[];
  recommendedSplit: SplitStoreFulfillmentPlan | null;
}

/**
 * Evaluates all verified pharmacies in the user's active city for a multi-medicine
 * basket, returning ranked Single-Store fulfillment options and an optimal
 * 2-Store Split plan whenever splitting improves coverage or lowers total bill.
 */
export function compareBasketAcrossPharmacies(options: {
  basketItems: BasketItem[];
  medicines: Medicine[];
  pharmacies: Pharmacy[];
}): BasketComparisonResult {
  const { basketItems, medicines, pharmacies } = options;

  const resolvedBasket = basketItems
    .map((bi) => {
      const med = medicines.find((m) => m.id === bi.medicineId);
      if (!med) return null;
      return { medicine: med, quantity: Math.max(1, bi.quantity) };
    })
    .filter(Boolean) as Array<{ medicine: Medicine; quantity: number }>;

  if (resolvedBasket.length === 0 || pharmacies.length === 0) {
    return { singleStoreOptions: [], recommendedSplit: null };
  }

  const singleStoreOptions: SingleStoreFulfillmentOption[] = pharmacies
    .map((pharmacy) => {
      const lines: PharmacyBasketLine[] = [];
      const missingMedicines: Medicine[] = [];
      let totalPrice = 0;
      let totalMrp = 0;

      for (const item of resolvedBasket) {
        const inv = pharmacy.stockInventory[item.medicine.id];
        const isAvailable =
          Boolean(inv) &&
          (inv.confidence === 'confirmed_stock' || inv.confidence === 'likely_stock') &&
          inv.quantity >= item.quantity;

        const mrpLine = item.medicine.mrp * item.quantity;
        totalMrp += mrpLine;

        if (isAvailable && inv) {
          const lineTotal = inv.price * item.quantity;
          totalPrice += lineTotal;
          lines.push({
            medicine: item.medicine,
            quantity: item.quantity,
            inStock: true,
            confidence: inv.confidence,
            unitPrice: inv.price,
            lineTotal,
            mrpTotal: mrpLine,
          });
        } else {
          missingMedicines.push(item.medicine);
          lines.push({
            medicine: item.medicine,
            quantity: item.quantity,
            inStock: false,
            confidence: inv?.confidence || 'out_of_stock',
            unitPrice: item.medicine.mrp,
            lineTotal: 0,
            mrpTotal: mrpLine,
          });
        }
      }

      const matchedCount = resolvedBasket.length - missingMedicines.length;
      const availableMrp = lines
        .filter((l) => l.inStock)
        .reduce((sum, l) => sum + l.mrpTotal, 0);

      return {
        pharmacy,
        matchedCount,
        totalRequestedCount: resolvedBasket.length,
        coveragePercent: Math.round((matchedCount / resolvedBasket.length) * 100),
        isCompleteMatch: matchedCount === resolvedBasket.length,
        totalPrice,
        totalMrp,
        savingsAmount: Math.max(0, availableMrp - totalPrice),
        lines,
        missingMedicines,
      };
    })
    .sort((a, b) => {
      // Highest coverage first, then lowest total price, then nearest distance
      if (b.matchedCount !== a.matchedCount) return b.matchedCount - a.matchedCount;
      if (a.totalPrice !== b.totalPrice) return a.totalPrice - b.totalPrice;
      return a.pharmacy.distanceKm - b.pharmacy.distanceKm;
    });

  // Compute optimal 2-store split if basket has >= 2 medicines
  let recommendedSplit: SplitStoreFulfillmentPlan | null = null;
  if (resolvedBasket.length >= 2 && pharmacies.length >= 2) {
    const bestSingle = singleStoreOptions[0];
    let bestCandidate: SplitStoreFulfillmentPlan | null = null;

    for (let i = 0; i < singleStoreOptions.length; i++) {
      for (let j = i + 1; j < singleStoreOptions.length; j++) {
        const optA = singleStoreOptions[i];
        const optB = singleStoreOptions[j];

        const primaryItems: PharmacyBasketLine[] = [];
        const secondaryItems: PharmacyBasketLine[] = [];
        let coveredCount = 0;
        let totalSplitPrice = 0;
        let totalMrp = 0;

        for (let k = 0; k < resolvedBasket.length; k++) {
          const lineA = optA.lines[k];
          const lineB = optB.lines[k];
          totalMrp += lineA.mrpTotal;

          if (lineA.inStock && lineB.inStock) {
            if (lineA.lineTotal <= lineB.lineTotal) {
              primaryItems.push(lineA);
              totalSplitPrice += lineA.lineTotal;
            } else {
              secondaryItems.push(lineB);
              totalSplitPrice += lineB.lineTotal;
            }
            coveredCount += 1;
          } else if (lineA.inStock) {
            primaryItems.push(lineA);
            totalSplitPrice += lineA.lineTotal;
            coveredCount += 1;
          } else if (lineB.inStock) {
            secondaryItems.push(lineB);
            totalSplitPrice += lineB.lineTotal;
            coveredCount += 1;
          }
        }

        if (primaryItems.length === 0 || secondaryItems.length === 0) {
          continue;
        }

        const improvesCoverage = coveredCount > bestSingle.matchedCount;
        const lowersPriceOnFullCoverage =
          coveredCount === resolvedBasket.length &&
          bestSingle.isCompleteMatch &&
          totalSplitPrice < bestSingle.totalPrice - 5;

        if (!improvesCoverage && !lowersPriceOnFullCoverage) {
          continue;
        }

        const reason = improvesCoverage
          ? `Fills ${coveredCount}/${resolvedBasket.length} items where no single nearby chemist stocks every medicine.`
          : `Saves an extra ₹${bestSingle.totalPrice - totalSplitPrice} compared to the lowest single-store counter total.`;

        if (
          !bestCandidate ||
          coveredCount > bestCandidate.coveredCount ||
          (coveredCount === bestCandidate.coveredCount &&
            totalSplitPrice < bestCandidate.totalSplitPrice)
        ) {
          bestCandidate = {
            primaryPharmacy: optA.pharmacy,
            secondaryPharmacy: optB.pharmacy,
            primaryItems,
            secondaryItems,
            coveredCount,
            totalRequestedCount: resolvedBasket.length,
            totalSplitPrice,
            totalMrp,
            savingsAmount: Math.max(0, totalMrp - totalSplitPrice),
            reason,
          };
        }
      }
    }

    recommendedSplit = bestCandidate;
  }

  return {
    singleStoreOptions,
    recommendedSplit,
  };
}
