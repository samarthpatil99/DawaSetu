import { Medicine } from '../types';

export interface BilingualMapping {
  terms: string[];
  expandedKeywords: string[];
  displayHint: string;
}

export const BILINGUAL_CLINICAL_DICTIONARY: BilingualMapping[] = [
  {
    terms: ['bukhar', 'bukhaar', 'बुखार', 'tap', 'taap', 'fever', 'dard', 'दर्द', 'sir dard', 'सिर दर्द', 'body pain'],
    expandedKeywords: ['paracetamol', 'dolo', 'calpol', 'fever', 'pain', 'antipyretic'],
    displayHint: 'Fever & Pain (Paracetamol / Dolo / Calpol)',
  },
  {
    terms: ['sugar', 'शुगर', 'madhumeh', 'मधुमेह', 'diabetes', 'diabetis', 'diabities', 'insulin'],
    expandedKeywords: ['diabetes', 'glycomet', 'metformin', 'glimepiride'],
    displayHint: 'Diabetes & Blood Sugar (Glycomet-GP)',
  },
  {
    terms: ['bp', 'blood pressure', 'रक्तचाप', 'बीपी', 'hypertension', 'heart', 'dil', 'दिल'],
    expandedKeywords: ['telma', 'telmisartan', 'cardiology', 'blood pressure', 'hypertension'],
    displayHint: 'Blood Pressure / Cardiology (Telma / Telmisartan)',
  },
  {
    terms: ['gas', 'गैस', 'acidity', 'एसिडिटी', 'pet', 'पेट', 'jalan', 'जलन', 'ulti', 'उल्टी', 'gastric'],
    expandedKeywords: ['pantoprazole', 'pantocid', 'pan-d', 'gastro', 'acidity', 'domperidone'],
    displayHint: 'Acidity & Gas Relief (Pantocid / Pan-D)',
  },
  {
    terms: ['khansi', 'खांसी', 'sardi', 'सर्दी', 'jukam', 'जुकाम', 'chheenk', 'allergy', 'एलर्जी', 'asthma', 'dama'],
    expandedKeywords: ['montair', 'montelukast', 'levocetirizine', 'allergic', 'sneezing'],
    displayHint: 'Cold, Sneezing & Allergy (Montair-LC)',
  },
  {
    terms: ['thyroid', 'थायराइड', 'gala', 'tsh', 'hypothyroid'],
    expandedKeywords: ['thyroid', 'eltroxin', 'thyroxine'],
    displayHint: 'Thyroid Care (Eltroxin)',
  },
  {
    terms: ['infection', 'इंफेक्शन', 'antibiotic', 'gala kharab', 'dant dard', 'infection ki dawa'],
    expandedKeywords: ['antibiotics', 'augmentin', 'amoxicillin', 'clavulanate'],
    displayHint: 'Antibiotics (Augmentin 625 Duo)',
  },
  {
    terms: ['calcium', 'कैल्शियम', 'haddi', 'हड्डी', 'joint', 'ghutna', 'vitamin d', 'elder', 'buzurg'],
    expandedKeywords: ['shelcal', 'calcium', 'vitamin d3', 'elder care'],
    displayHint: 'Bone & Calcium Care (Shelcal 500)',
  },
  {
    terms: ['baccha', 'बच्चा', 'baby', 'child', 'shishu', 'paediatric', 'pediatric', 'dast', 'दस्त', 'ors', 'paani ki kami'],
    expandedKeywords: ['child care', 'paediatric', 'drops', 'electral', 'ors', 'dehydration'],
    displayHint: 'Child Care & ORS (Calpol Drops / Electral)',
  },
  {
    terms: ['sasta', 'सस्ता', 'generic', 'जेनेरिक', 'jan aushadhi', 'जन औषधि', 'sarkari dawa', 'pmbjp'],
    expandedKeywords: ['jan aushadhi', 'pmbjp'],
    displayHint: 'PM Jan Aushadhi Certified Generics',
  },
];

export interface BilingualSearchResult {
  matches: Medicine[];
  detectedHint: string | null;
  normalizedQuery: string;
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function hasFuzzyTokenMatch(queryToken: string, candidateText: string): boolean {
  if (queryToken.length < 4) return false;
  const words = candidateText
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 4);
  const maxDist = queryToken.length >= 7 ? 2 : 1;
  return words.some((word) => {
    if (Math.abs(word.length - queryToken.length) > maxDist) return false;
    return levenshteinDistance(queryToken, word) <= maxDist;
  });
}

/**
 * Matches medicines using exact brand/salt lookup, Hindi/Hinglish symptom mapping,
 * and typo-tolerant fuzzy matching.
 */
export function searchMedicinesBilingual(
  medicines: Medicine[],
  rawQuery: string
): BilingualSearchResult {
  const normalizedQuery = rawQuery.trim().toLowerCase();
  if (!normalizedQuery) {
    return {
      matches: medicines,
      detectedHint: null,
      normalizedQuery: '',
    };
  }

  let detectedHint: string | null = null;
  const expandedTerms = new Set<string>([normalizedQuery]);

  for (const mapping of BILINGUAL_CLINICAL_DICTIONARY) {
    const matchedTerm = mapping.terms.some(
      (term) =>
        normalizedQuery.includes(term.toLowerCase()) ||
        term.toLowerCase() === normalizedQuery
    );
    if (matchedTerm) {
      if (!detectedHint) {
        detectedHint = mapping.displayHint;
      }
      mapping.expandedKeywords.forEach((kw) => expandedTerms.add(kw.toLowerCase()));
    }
  }

  const queryTokens = normalizedQuery
    .split(/\s+/)
    .filter((t) => t.length >= 2);

  const scored = medicines
    .map((med) => {
      const brandLower = med.brandName.toLowerCase();
      const saltLower = med.genericSalt.toLowerCase();
      const categoryLower = med.category.toLowerCase();
      const classLower = med.therapeuticClass.toLowerCase();
      const mfgLower = med.manufacturer.toLowerCase();
      const usesLower = med.uses.join(' ').toLowerCase();
      const combined = `${brandLower} ${saltLower} ${categoryLower} ${classLower} ${mfgLower} ${usesLower}`;

      let score = 0;

      if (brandLower === normalizedQuery) score += 100;
      else if (brandLower.startsWith(normalizedQuery)) score += 80;
      else if (brandLower.includes(normalizedQuery)) score += 60;

      if (saltLower.includes(normalizedQuery)) score += 55;
      if (categoryLower.includes(normalizedQuery)) score += 45;
      if (classLower.includes(normalizedQuery) || usesLower.includes(normalizedQuery)) {
        score += 35;
      }
      if (mfgLower.includes(normalizedQuery)) score += 25;

      // Expanded Hindi/Hinglish matches
      for (const kw of expandedTerms) {
        if (kw !== normalizedQuery && combined.includes(kw)) {
          score += 30;
        }
      }

      // Multi-token & fuzzy typo tolerance
      if (score === 0 && queryTokens.length > 0) {
        let tokenHits = 0;
        for (const tok of queryTokens) {
          if (combined.includes(tok) || hasFuzzyTokenMatch(tok, combined)) {
            tokenHits += 1;
          }
        }
        if (tokenHits > 0) {
          score += tokenHits * 20;
        }
      }

      return { med, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return {
    matches: scored.map((s) => s.med),
    detectedHint,
    normalizedQuery,
  };
}

export function isWebSpeechSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export interface VoiceRecognitionSession {
  stop: () => void;
}

export function startVoiceRecognition(options: {
  lang: 'en-IN' | 'hi-IN';
  onInterimResult?: (transcript: string) => void;
  onFinalResult: (transcript: string) => void;
  onError: (reason: string) => void;
  onEnd: () => void;
}): VoiceRecognitionSession | null {
  if (typeof window === 'undefined') {
    options.onError('Voice input is only available in browser environments.');
    options.onEnd();
    return null;
  }

  const w = window as unknown as Record<string, any>;
  const SpeechRecognitionCtor = w.SpeechRecognition || w.webkitSpeechRecognition;

  if (!SpeechRecognitionCtor) {
    options.onError(
      'Live microphone speech recognition is unavailable in this browser. Select a Hindi/English quick voice phrase below or type directly.'
    );
    options.onEnd();
    return null;
  }

  try {
    const recognition = new SpeechRecognitionCtor();
    recognition.lang = options.lang;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    let receivedFinal = false;

    recognition.onresult = (event: any) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0]?.transcript || '';
        if (event.results[i].isFinal) {
          finalText += chunk;
        } else {
          interim += chunk;
        }
      }
      if (interim && options.onInterimResult) {
        options.onInterimResult(interim.trim());
      }
      if (finalText.trim()) {
        receivedFinal = true;
        options.onFinalResult(finalText.trim());
      }
    };

    recognition.onerror = (event: any) => {
      const code = event?.error || 'unknown';
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        options.onError(
          'Microphone permission blocked. Allow mic access or tap a bilingual Hindi/English quick search chip below.'
        );
      } else if (code === 'no-speech') {
        options.onError('No speech detected. Please speak the medicine or symptom clearly.');
      } else {
        options.onError('Voice capture interrupted. Please try again or type your search.');
      }
    };

    recognition.onend = () => {
      if (!receivedFinal) {
        options.onEnd();
      } else {
        options.onEnd();
      }
    };

    recognition.start();

    return {
      stop: () => {
        try {
          recognition.stop();
        } catch {
          // Ignore stop errors if already ended
        }
      },
    };
  } catch {
    options.onError('Unable to initialize microphone recognition in this frame.');
    options.onEnd();
    return null;
  }
}
