import assert from 'node:assert/strict';
import { MOCK_MEDICINES, MOCK_PHARMACIES, MOCK_FAMILY_MEMBERS } from '../../data/mockData';
import { searchMedicinesBilingual } from '../bilingualSearch';
import {
  evaluateClinicalSafety,
  compareBasketAcrossPharmacies,
  getCityPharmaciesWithDynamicDistance,
} from '../clinicalSafetyAndBasket';
import { buildDeterministicQrMatrix, buildQrSvgMarkup } from '../printablePass';

function runProductionEngineTests() {
  // 1. Multi-city pharmacy coverage across all 6 Indian cities
  const cities = ['Bengaluru', 'Mumbai', 'Delhi NCR', 'Hyderabad', 'Pune', 'Chennai'];
  for (const city of cities) {
    const cityPharmacies = getCityPharmaciesWithDynamicDistance(MOCK_PHARMACIES, city, '');
    assert.ok(cityPharmacies.length >= 3, `Expected >= 3 pharmacies in ${city}`);
    assert.ok(
      cityPharmacies.some((p) => p.type === 'Jan Aushadhi Kendra'),
      `Expected a Jan Aushadhi Kendra in ${city}`
    );
    assert.ok(
      cityPharmacies.some((p) => p.openTime.toLowerCase().includes('24')),
      `Expected a 24x7 chemist in ${city}`
    );
  }

  // 2. Bilingual Hindi & Hinglish medicine lookup + typo tolerance
  const bukharRes = searchMedicinesBilingual(MOCK_MEDICINES, 'bukhar');
  assert.ok(bukharRes.matches.some((m) => m.id === 'med-dolo-650'));
  assert.ok(bukharRes.detectedHint?.includes('Fever'));

  const devanagariGas = searchMedicinesBilingual(MOCK_MEDICINES, 'गैस');
  assert.ok(devanagariGas.matches.some((m) => m.id === 'med-pantocid-40'));

  const typoTelma = searchMedicinesBilingual(MOCK_MEDICINES, 'Telmisartn');
  assert.ok(typoTelma.matches.some((m) => m.id === 'med-telma-40'));

  // 3. Family allergy conflict detection
  const samarth = MOCK_FAMILY_MEMBERS.find((m) => m.id === 'fam-self')!; // Penicillin sensitivity
  const augmentin = MOCK_MEDICINES.find((m) => m.id === 'med-augmentin-625')!;
  const allergyWarnings = evaluateClinicalSafety({
    candidateMedicines: [augmentin],
    allCatalogMedicines: MOCK_MEDICINES,
    familyMember: samarth,
  });
  assert.ok(
    allergyWarnings.some((w) => w.type === 'allergy_conflict' && w.severity === 'critical'),
    'Expected critical penicillin allergy warning for Augmentin 625 Duo'
  );

  // Sulfa allergy check for Father (Ashok) with Glycomet-GP 1 (Glimepiride)
  const ashok = MOCK_FAMILY_MEMBERS.find((m) => m.id === 'fam-father')!;
  const glycomet = MOCK_MEDICINES.find((m) => m.id === 'med-glycomet-gp1')!;
  const sulfaWarnings = evaluateClinicalSafety({
    candidateMedicines: [glycomet],
    allCatalogMedicines: MOCK_MEDICINES,
    familyMember: ashok,
  });
  assert.ok(
    sulfaWarnings.some((w) => w.type === 'allergy_conflict'),
    'Expected sulfa precaution warning for Glycomet-GP 1'
  );

  // 4. Duplicate active salt detection (Dolo 650 + Calpol 650 = duplicate Paracetamol)
  const dolo = MOCK_MEDICINES.find((m) => m.id === 'med-dolo-650')!;
  const calpol = MOCK_MEDICINES.find((m) => m.id === 'med-calpol-650')!;
  const dupWarnings = evaluateClinicalSafety({
    candidateMedicines: [dolo, calpol],
    allCatalogMedicines: MOCK_MEDICINES,
  });
  assert.ok(
    dupWarnings.some((w) => w.type === 'duplicate_salt' && w.title.includes('Paracetamol')),
    'Expected duplicate active salt warning for Dolo 650 + Calpol 650'
  );

  // 5. Multi-medicine basket comparison & split-pharmacy recommendation
  const bengaluruPharmacies = getCityPharmaciesWithDynamicDistance(
    MOCK_PHARMACIES,
    'Bengaluru',
    'Indiranagar'
  );
  // Basket mixing branded Telma 40 (only in regular chemists) + Jan Aushadhi Paracetamol 650 (only in Jan Aushadhi)
  const splitComparison = compareBasketAcrossPharmacies({
    basketItems: [
      { medicineId: 'med-telma-40', quantity: 1 },
      { medicineId: 'med-jan-paracetamol-650', quantity: 1 },
    ],
    medicines: MOCK_MEDICINES,
    pharmacies: bengaluruPharmacies,
  });
  assert.ok(splitComparison.singleStoreOptions.length > 0);
  assert.ok(
    splitComparison.recommendedSplit !== null,
    'Expected split-pharmacy recommendation when no single store stocks both items'
  );
  assert.equal(splitComparison.recommendedSplit!.coveredCount, 2);

  // 6. Deterministic SVG QR Matrix generation
  const qrMatrix = buildDeterministicQrMatrix('MF-TOKEN-8841-SKM-IND');
  assert.equal(qrMatrix.length, 21);
  assert.equal(qrMatrix[0].length, 21);
  const svgMarkup = buildQrSvgMarkup('MF-TOKEN-8841-SKM-IND');
  assert.ok(svgMarkup.startsWith('<svg') && svgMarkup.includes('</svg>'));

  console.log('All production engine unit tests passed successfully.');
}

runProductionEngineTests();
