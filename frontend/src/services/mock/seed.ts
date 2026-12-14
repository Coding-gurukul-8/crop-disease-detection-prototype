// PLACEHOLDER DATA — replace with ml/models/class_names.json + real, expert-reviewed descriptions later.
// The 8 classes below are an assumption for the prototype demo.
import type { Disease, DiseaseInfo, Prediction } from '@/types'

export const CONFIDENCE_THRESHOLD = 0.7

export const DISEASES: Disease[] = [
  {
    id: 1,
    crop: 'Tomato',
    disease: 'Early Blight',
    is_healthy: false,
    description:
      'A fungal disease (Alternaria solani) that first appears on older leaves as dark spots with concentric rings, and can reduce yield if it spreads to the fruit.',
    symptoms: [
      'Dark brown spots with concentric "target" rings on lower leaves',
      'Yellowing tissue around the spots',
      'Leaves drying and dropping from the bottom up',
      'Dark, sunken lesions near the stem end of fruit',
    ],
    prevention: [
      'Rotate crops; avoid planting tomatoes in the same plot for 2–3 years',
      'Water at the base of plants and avoid wetting leaves',
      'Space plants for good airflow and stake them off the ground',
      'Remove plant debris at the end of the season',
    ],
    management: [
      'Remove and destroy badly affected lower leaves',
      'Apply a recommended protectant fungicide at the first signs',
      'Mulch around plants to stop soil splash',
      'Consult your local agricultural extension officer for approved products and doses',
    ],
  },
  {
    id: 2,
    crop: 'Tomato',
    disease: 'Late Blight',
    is_healthy: false,
    description:
      'A fast-spreading disease (Phytophthora infestans) favoured by cool, wet weather. It can destroy leaves, stems and fruit within days.',
    symptoms: [
      'Large, irregular water-soaked patches on leaves that turn brown',
      'White, fuzzy growth on the underside of leaves in humid weather',
      'Dark, greasy-looking lesions on stems',
      'Firm brown blotches on fruit',
    ],
    prevention: [
      'Plant certified disease-free seedlings and resistant varieties where available',
      'Avoid overhead irrigation and water early in the day',
      'Keep plants well spaced and pruned for airflow',
      'Destroy volunteer tomato and potato plants nearby',
    ],
    management: [
      'Remove and bag infected plants immediately; do not compost them',
      'Apply a recommended fungicide promptly during cool, wet spells',
      'Harvest unaffected fruit early if the weather stays wet',
      'Check with your local agricultural expert for approved treatments',
    ],
  },
  {
    id: 3,
    crop: 'Tomato',
    disease: 'Healthy',
    is_healthy: true,
    description: 'The leaf shows no visible signs of disease. Colour, shape and texture look normal.',
    symptoms: [
      'Even green colour across the leaf',
      'No spots, lesions, or mould',
      'Normal leaf shape without curling or wilting',
    ],
    prevention: [
      'Keep up regular scouting, at least once a week',
      'Water at the base and avoid wet foliage',
      'Rotate crops each season',
      'Remove fallen leaves and debris',
    ],
    management: [
      'No treatment needed',
      'Continue balanced watering and feeding',
      'Re-scan if you notice new spots or discolouration',
    ],
  },
  {
    id: 4,
    crop: 'Potato',
    disease: 'Early Blight',
    is_healthy: false,
    description:
      'A fungal disease (Alternaria solani) causing leaf spots on potato foliage. It is most damaging when plants are stressed late in the season.',
    symptoms: [
      'Small dark spots that grow into rings on older leaves',
      'Yellow halo around lesions',
      'Premature leaf death in severe cases',
      'Dark, dry, sunken patches on tubers',
    ],
    prevention: [
      'Use certified, disease-free seed potatoes',
      'Rotate with non-solanaceous crops',
      'Maintain adequate fertility and irrigation to reduce plant stress',
      'Remove volunteer potato plants',
    ],
    management: [
      'Remove heavily infected foliage',
      'Apply a recommended fungicide on a protective schedule',
      'Hill soil well to protect tubers',
      'Ask your local extension service for approved products',
    ],
  },
  {
    id: 5,
    crop: 'Potato',
    disease: 'Late Blight',
    is_healthy: false,
    description:
      'A serious disease (Phytophthora infestans) that spreads quickly in cool, humid conditions and can rot tubers in storage.',
    symptoms: [
      'Pale green to brown water-soaked lesions on leaves',
      'White mould on the underside of leaves in humid weather',
      'Brown streaks on stems',
      'Reddish-brown, firm rot inside affected tubers',
    ],
    prevention: [
      'Plant certified seed and resistant varieties where possible',
      'Avoid overhead irrigation late in the day',
      'Destroy cull piles and volunteer plants',
      'Hill soil to keep tubers covered',
    ],
    management: [
      'Remove and destroy infected plants',
      'Apply a recommended fungicide quickly when conditions favour disease',
      'Delay harvest until vines are dead, and store only healthy tubers',
      'Consult an agricultural expert for approved treatments',
    ],
  },
  {
    id: 6,
    crop: 'Potato',
    disease: 'Healthy',
    is_healthy: true,
    description: 'The leaf appears healthy, with no visible signs of disease.',
    symptoms: [
      'Uniform green leaf colour',
      'No lesions, spots, or mould',
      'Normal leaf shape and texture',
    ],
    prevention: [
      'Scout regularly, especially after rain',
      'Rotate crops each season',
      'Use certified seed potatoes',
      'Keep fields free of volunteer plants',
    ],
    management: [
      'No treatment needed',
      'Continue normal irrigation and fertilisation',
      'Re-scan if symptoms appear',
    ],
  },
  {
    id: 7,
    crop: 'Corn',
    disease: 'Common Rust',
    is_healthy: false,
    description:
      'A fungal disease (Puccinia sorghi) that produces rust-coloured pustules on both sides of corn leaves, more common in cool, humid weather.',
    symptoms: [
      'Small, circular to oval reddish-brown pustules on both leaf surfaces',
      'Pustules that release powdery rust-coloured spores',
      'Leaves turning yellow and drying when heavily infected',
      'Pustules turning black late in the season',
    ],
    prevention: [
      'Plant rust-resistant hybrids',
      'Plant early to avoid peak rust weather',
      'Avoid overcrowding and ensure good airflow',
      'Rotate crops and manage residue',
    ],
    management: [
      'Scout fields regularly, especially before tasselling',
      'Apply a recommended fungicide if infection is heavy on young plants',
      'Maintain balanced nutrition',
      'Check with your local agricultural expert before treating',
    ],
  },
  {
    id: 8,
    crop: 'Corn',
    disease: 'Healthy',
    is_healthy: true,
    description: 'The leaf looks healthy with no visible rust or other lesions.',
    symptoms: [
      'Uniform green colour',
      'No pustules or lesions',
      'Normal leaf shape',
    ],
    prevention: [
      'Scout fields regularly',
      'Use resistant hybrids where rust is common',
      'Rotate crops',
      'Keep nutrition balanced',
    ],
    management: [
      'No treatment needed',
      'Continue normal crop care',
      'Re-scan if you see new spots or discolouration',
    ],
  },
]

for (const item of DISEASES) {
  item.image_url = null
  item.severity_typical = item.is_healthy
    ? 'None'
    : item.disease === 'Late Blight' || item.disease === 'Common Rust'
      ? 'High'
      : 'Moderate'
  item.season = item.disease === 'Late Blight'
    ? 'Cool, wet and humid periods'
    : item.disease === 'Common Rust'
      ? 'Cool to moderate temperatures'
      : 'Warm growing season'
  item.spreads_by = item.is_healthy
    ? ['Not applicable']
    : ['Infected plant material', 'Wind or water splash', 'Contaminated tools']
}
export function toDiseaseInfo(d: Disease): DiseaseInfo {
  return {
    description: d.description,
    symptoms: d.symptoms,
    prevention: d.prevention,
    management: d.management,
  }
}

export function findDisease(crop: string, disease: string): Disease | undefined {
  return DISEASES.find((d) => d.crop === crop && d.disease === disease)
}

export const DEMO_EMAIL = 'demo@cropcare.app'
// MOCK ONLY — the real backend hashes passwords.
export const DEMO_PASSWORD = 'Demo@1234'

const DAY_MS = 86_400_000

/** [diseaseId, confidence, daysAgo] — oldest first so ids ascend with time. */
const SEED_SCANS: [number, number, number][] = [
  [1, 0.93, 29],
  [5, 0.88, 27],
  [7, 0.91, 25],
  [3, 0.96, 23],
  [6, 0.94, 21],
  [2, 0.58, 19], // uncertain
  [8, 0.97, 16],
  [4, 0.84, 14],
  [1, 0.79, 11],
  [7, 0.66, 9], // uncertain
  [2, 0.92, 6],
  [5, 0.81, 4],
  [3, 0.95, 2],
  [4, 0.52, 0.12], // uncertain, ~3 hours ago
]

export function buildSeedPredictions(now: number): (Prediction & { user_id: number })[] {
  return SEED_SCANS.map(([diseaseId, confidence, daysAgo], i) => {
    const d = DISEASES.find((x) => x.id === diseaseId) ?? DISEASES[0]!
    return {
      id: i + 1,
      user_id: 1,
      crop: d.crop,
      disease: d.disease,
      confidence,
      is_confident: confidence >= CONFIDENCE_THRESHOLD,
      image_url: null,
      created_at: new Date(now - daysAgo * DAY_MS).toISOString(),
      disease_info: toDiseaseInfo(d),
    }
  })
}

export function buildDemoUser(now: number) {
  return {
    id: 1,
    name: 'Demo Farmer',
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    phone: null,
    location: 'Kolkata, West Bengal',
    profile_photo_url: null,
    preferred_crops: ['Tomato', 'Potato'],
    created_at: new Date(now - 45 * DAY_MS).toISOString(),
    last_login_at: new Date(now - DAY_MS).toISOString(),
    onboarded: true, // the demo account never sees the welcome wizard
  }
}
