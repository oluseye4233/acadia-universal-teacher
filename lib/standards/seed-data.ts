// Educational standards reference data
// Used in onboarding and curriculum alignment

export const INSTITUTION_TYPES = [
  { id: 'k12', label: 'K-12 School', icon: '🏫' },
  { id: 'higher_education', label: 'Higher Education', icon: '🎓' },
  { id: 'corporate', label: 'Corporate Training', icon: '🏢' },
  { id: 'homeschool', label: 'Homeschool', icon: '🏠' },
] as const

export type InstitutionType = typeof INSTITUTION_TYPES[number]['id']

export interface Standard {
  id: string
  code: string
  title: string
  description: string
  country: string
  region?: string
  framework: string
  level: string
  subject?: string
  grade_range?: string
}

export const STANDARDS_LIST: Standard[] = [
  // USA
  {
    id: 'common_core_math',
    code: 'CCSS.MATH',
    title: 'Common Core Mathematics',
    description: 'USA — K-12 Mathematics Standards',
    country: 'US',
    framework: 'Common Core',
    level: 'K-12',
    subject: 'Mathematics',
    grade_range: 'K-12',
  },
  {
    id: 'common_core_ela',
    code: 'CCSS.ELA',
    title: 'Common Core ELA',
    description: 'USA — K-12 English Language Arts',
    country: 'US',
    framework: 'Common Core',
    level: 'K-12',
    subject: 'English Language Arts',
    grade_range: 'K-12',
  },
  {
    id: 'next_gen_sci',
    code: 'NGSS',
    title: 'Next Generation Science Standards',
    description: 'USA — K-12 Science',
    country: 'US',
    framework: 'NGSS',
    level: 'K-12',
    subject: 'Science',
    grade_range: 'K-12',
  },
  {
    id: 'ap_college_board',
    code: 'AP',
    title: 'AP College Board',
    description: 'USA — Advanced Placement (College Level)',
    country: 'US',
    framework: 'AP',
    level: 'Secondary',
    grade_range: '9-12',
  },

  // International Baccalaureate
  {
    id: 'ib_pyp',
    code: 'IB-PYP',
    title: 'IB Primary Years Programme',
    description: 'International Baccalaureate — Ages 3–12',
    country: 'INTERNATIONAL',
    framework: 'IB',
    level: 'Primary',
    grade_range: 'K-6',
  },
  {
    id: 'ib_myp',
    code: 'IB-MYP',
    title: 'IB Middle Years Programme',
    description: 'International Baccalaureate — Ages 11–16',
    country: 'INTERNATIONAL',
    framework: 'IB',
    level: 'Middle',
    grade_range: '6-10',
  },
  {
    id: 'ib_dp',
    code: 'IB-DP',
    title: 'IB Diploma Programme',
    description: 'International Baccalaureate — Ages 16–19',
    country: 'INTERNATIONAL',
    framework: 'IB',
    level: 'Secondary',
    grade_range: '11-12',
  },
  {
    id: 'ib_cp',
    code: 'IB-CP',
    title: 'IB Career-related Programme',
    description: 'International Baccalaureate — Career & Technical',
    country: 'INTERNATIONAL',
    framework: 'IB',
    level: 'Secondary',
    grade_range: '11-12',
  },

  // UK
  {
    id: 'uk_nc_ks1',
    code: 'UK-NC-KS1',
    title: 'UK National Curriculum KS1',
    description: 'England — Key Stage 1 (Ages 5–7)',
    country: 'GB',
    region: 'England',
    framework: 'UK National Curriculum',
    level: 'KS1',
    grade_range: 'Y1-Y2',
  },
  {
    id: 'uk_nc_ks2',
    code: 'UK-NC-KS2',
    title: 'UK National Curriculum KS2',
    description: 'England — Key Stage 2 (Ages 7–11)',
    country: 'GB',
    region: 'England',
    framework: 'UK National Curriculum',
    level: 'KS2',
    grade_range: 'Y3-Y6',
  },
  {
    id: 'uk_nc_ks3',
    code: 'UK-NC-KS3',
    title: 'UK National Curriculum KS3',
    description: 'England — Key Stage 3 (Ages 11–14)',
    country: 'GB',
    region: 'England',
    framework: 'UK National Curriculum',
    level: 'KS3',
    grade_range: 'Y7-Y9',
  },
  {
    id: 'uk_gcse',
    code: 'UK-GCSE',
    title: 'GCSE',
    description: 'England — General Certificate of Secondary Education (Ages 14–16)',
    country: 'GB',
    framework: 'GCSE',
    level: 'Secondary',
    grade_range: 'Y10-Y11',
  },
  {
    id: 'uk_alevel',
    code: 'UK-ALEVEL',
    title: 'A-Level',
    description: 'England — Advanced Level (Ages 16–18)',
    country: 'GB',
    framework: 'A-Level',
    level: 'Sixth Form',
    grade_range: 'Y12-Y13',
  },

  // Europe
  {
    id: 'bologna',
    code: 'EQF',
    title: 'Bologna / EQF',
    description: 'European Qualifications Framework — Levels 1–8',
    country: 'EU',
    framework: 'Bologna Process',
    level: 'Higher Education',
  },
  {
    id: 'french_nationale',
    code: 'FR-EN',
    title: 'Éducation Nationale',
    description: 'France — National Education Programme',
    country: 'FR',
    framework: 'Éducation Nationale',
    level: 'K-12',
  },
  {
    id: 'german_kultusminister',
    code: 'DE-KMK',
    title: 'KMK Bildungsstandards',
    description: 'Germany — Standing Conference Standards',
    country: 'DE',
    framework: 'KMK',
    level: 'K-12',
  },

  // International
  {
    id: 'unesco_isced',
    code: 'ISCED',
    title: 'UNESCO ISCED',
    description: 'UNESCO International Standard Classification of Education',
    country: 'INTERNATIONAL',
    framework: 'ISCED',
    level: 'All Levels',
  },
  {
    id: 'cambridge_igcse',
    code: 'IGCSE',
    title: 'Cambridge IGCSE',
    description: 'Cambridge — International General Certificate',
    country: 'INTERNATIONAL',
    framework: 'Cambridge Assessment',
    level: 'Secondary',
    grade_range: '9-10',
  },
  {
    id: 'cambridge_as_a',
    code: 'CAM-AS-A',
    title: 'Cambridge AS & A Level',
    description: 'Cambridge — Advanced Subsidiary & Advanced',
    country: 'INTERNATIONAL',
    framework: 'Cambridge Assessment',
    level: 'Secondary',
    grade_range: '11-12',
  },

  // Australia
  {
    id: 'aus_ac',
    code: 'AC',
    title: 'Australian Curriculum',
    description: 'Australia — National F-10 Curriculum',
    country: 'AU',
    framework: 'Australian Curriculum',
    level: 'K-10',
  },

  // Corporate / Professional
  {
    id: 'bloom_taxonomy',
    code: 'BLOOM',
    title: "Bloom's Taxonomy",
    description: 'Universal — Cognitive learning objectives framework',
    country: 'INTERNATIONAL',
    framework: "Bloom's Taxonomy",
    level: 'All',
  },
  {
    id: 'cefr',
    code: 'CEFR',
    title: 'CEFR Language Framework',
    description: 'Europe — Common European Framework of Reference for Languages',
    country: 'EU',
    framework: 'CEFR',
    level: 'All',
    subject: 'Languages',
  },
]

// Lookup by id
export const STANDARDS_BY_ID = Object.fromEntries(
  STANDARDS_LIST.map(s => [s.id, s])
)

// Filter by country code
export function getStandardsByCountry(countryCode: string): Standard[] {
  return STANDARDS_LIST.filter(
    s => s.country === countryCode || s.country === 'INTERNATIONAL'
  )
}

// Standards grouped for onboarding display
export const STANDARDS_GROUPS = {
  'USA': STANDARDS_LIST.filter(s => s.country === 'US'),
  'International Baccalaureate': STANDARDS_LIST.filter(s => s.framework === 'IB'),
  'United Kingdom': STANDARDS_LIST.filter(s => s.country === 'GB'),
  'Europe': STANDARDS_LIST.filter(s => s.country === 'EU' || s.country === 'FR' || s.country === 'DE'),
  'International': STANDARDS_LIST.filter(s => s.country === 'INTERNATIONAL'),
  'Australia': STANDARDS_LIST.filter(s => s.country === 'AU'),
}
