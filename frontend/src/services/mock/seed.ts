// PLACEHOLDER DATA - replace with ml/models/class_names.json + real, expert-reviewed descriptions later.
// The 8 classes below match the project's dataset (25,902 images, 8 crop-disease classes).
// The descriptions, symptoms and advice are GENERAL educational text written for the demo and have NOT been
// reviewed by an agronomist. They contain no doses or product names on purpose; verify against a trusted source
// (e.g. your state agricultural university or extension service) before presenting them as fact.
import type { CropField, Disease, DiseaseInfo, Prediction, PredictionSeverity } from '@/types'
import type { DemoScenario } from '@/services/mock/demoKeys'
import { createRng, pick, pickMany, pickWeighted, randInt, randRange } from '@/services/mock/prng'

export const CONFIDENCE_THRESHOLD = 0.7

export const DISEASES: Disease[] = [
  {
    id: 1,
    crop: "Orange",
    disease: "Citrus Greening",
    is_healthy: false,
    description: "A serious bacterial disease (Huanglongbing, HLB) of citrus spread by a small sap-sucking insect called the Asian citrus psyllid. Infected trees decline slowly and bear small, misshapen, bitter fruit.",
    symptoms: ["Yellow, blotchy mottling on leaves that does not follow the veins symmetrically", "Small, lopsided fruit that stays partly green", "Fruit that tastes bitter and has aborted seeds", "Thin canopy and twig dieback as the tree declines"],
    prevention: ["Plant only certified disease-free nursery trees", "Monitor for and manage the psyllid insect that spreads the disease", "Inspect trees regularly and note any leaf mottling early", "Control weeds and avoid moving plant cuttings from infected areas"],
    management: ["Report suspected trees to your local agricultural or horticulture officer", "Infected trees cannot be cured; experts usually advise removing them to protect neighbouring trees", "Manage insect vectors as advised by local experts", "Keep trees well nourished and watered to slow decline while awaiting advice"],
    severity_typical: "High",
    season: "Year-round; insect spread is higher during new leaf growth",
    spreads_by: ["Insect vector (psyllid)", "Infected planting material", "Grafting with contaminated tools"],
    image_url: null,
  },
  {
    id: 2,
    crop: "Tomato",
    disease: "Yellow Leaf Curl Virus",
    is_healthy: false,
    description: "A viral disease spread by whiteflies. Infected tomato plants become stunted with leaves that curl upward and turn yellow, and they produce little fruit.",
    symptoms: ["Leaves curling upward and inward", "Yellowing along the leaf edges", "Stunted, bushy plants", "Few flowers and poor fruit set"],
    prevention: ["Use virus-resistant or tolerant tomato varieties where available", "Protect seedlings from whiteflies with fine nets", "Remove weeds and old crop residue that shelter whiteflies", "Rogue out and destroy infected plants early"],
    management: ["Remove and destroy infected plants so whiteflies cannot carry the virus onward", "Control whiteflies using methods recommended by your local agricultural officer", "Avoid planting new seedlings next to infected plots", "There is no cure for infected plants; focus on protecting healthy ones"],
    severity_typical: "High",
    season: "Warm, dry weather when whitefly numbers are high",
    spreads_by: ["Whiteflies", "Infected seedlings"],
    image_url: null,
  },
  {
    id: 3,
    crop: "Soybean",
    disease: "Healthy",
    is_healthy: true,
    description: "The soybean leaf looks healthy, with an even green colour and no visible spots, mould or discolouration.",
    symptoms: ["Uniform green colour", "No spots, lesions or powdery growth", "Normal leaf shape and size"],
    prevention: ["Scout fields regularly and look under leaves too", "Rotate crops from season to season", "Use certified, good-quality seed", "Keep soil nutrition and drainage balanced"],
    management: ["No treatment needed", "Continue normal crop care", "Re-scan if you notice new spots or discolouration"],
    severity_typical: "None",
    season: "Not applicable",
    spreads_by: ["Not applicable"],
    image_url: null,
  },
  {
    id: 4,
    crop: "Peach",
    disease: "Bacterial Spot",
    is_healthy: false,
    description: "A bacterial disease (Xanthomonas) that causes small dark spots on peach leaves and fruit. In wet, windy weather it can cause leaf drop and blemished fruit.",
    symptoms: ["Small, angular, water-soaked spots on leaves", "Spots that turn purple-brown and may fall out, leaving a \"shot-hole\" look", "Yellowing and early leaf drop", "Pitted, cracked or spotted fruit skin"],
    prevention: ["Choose varieties with better resistance where available", "Avoid overhead watering and keep foliage dry", "Prune to open up the canopy for airflow", "Clean up fallen leaves and fruit"],
    management: ["Remove and dispose of badly infected twigs and leaves", "Ask your local horticulture officer which protective treatments are approved in your area", "Avoid working in the orchard when foliage is wet", "Maintain tree vigour with balanced nutrition and watering"],
    severity_typical: "Moderate",
    season: "Warm, wet and windy weather",
    spreads_by: ["Rain and wind splash", "Infected plant material", "Contaminated pruning tools"],
    image_url: null,
  },
  {
    id: 5,
    crop: "Tomato",
    disease: "Bacterial Spot",
    is_healthy: false,
    description: "A bacterial disease (Xanthomonas) that causes small dark spots on tomato leaves, stems and fruit. It spreads quickly in warm, wet and humid weather.",
    symptoms: ["Small, dark, water-soaked spots on leaves", "Spots with yellow halos that may merge", "Raised, scabby spots on green fruit", "Leaves yellowing and dropping in severe cases"],
    prevention: ["Use clean, disease-free seed and transplants", "Avoid overhead irrigation and water at the base", "Rotate away from tomato and pepper for 2 to 3 years", "Do not handle plants when they are wet"],
    management: ["Remove and destroy badly infected plants or leaves", "Disinfect tools and hands after working with infected plants", "Ask your local agricultural officer about approved protective treatments", "Keep plants spaced and staked for good airflow"],
    severity_typical: "Moderate",
    season: "Warm, wet and humid weather",
    spreads_by: ["Rain splash", "Infected seed and seedlings", "Contaminated tools and hands"],
    image_url: null,
  },
  {
    id: 6,
    crop: "Tomato",
    disease: "Late Blight",
    is_healthy: false,
    description: "A fast-spreading disease (Phytophthora infestans) favoured by cool, wet weather. It can destroy tomato leaves, stems and fruit within days.",
    symptoms: ["Large, irregular water-soaked patches on leaves that turn brown", "White, fuzzy growth on the underside of leaves in humid weather", "Dark, greasy-looking lesions on stems", "Firm brown blotches on fruit"],
    prevention: ["Plant certified disease-free seedlings and resistant varieties where available", "Avoid overhead irrigation and water early in the day", "Keep plants well spaced and pruned for airflow", "Destroy volunteer tomato and potato plants nearby"],
    management: ["Remove and bag infected plants immediately; do not compost them", "Ask your local agricultural officer about approved protective treatments, especially in cool, wet spells", "Harvest unaffected fruit early if the weather stays wet", "Check with a local agricultural expert for serious outbreaks"],
    severity_typical: "High",
    season: "Cool, wet and humid periods",
    spreads_by: ["Wind-blown spores", "Rain splash", "Infected plant material"],
    image_url: null,
  },
  {
    id: 7,
    crop: "Squash",
    disease: "Powdery Mildew",
    is_healthy: false,
    description: "A fungal disease that coats squash leaves with a white, powdery growth. It weakens the plant, reduces yield and can cause leaves to die early.",
    symptoms: ["White, powdery patches on the upper side of leaves", "Patches spreading to cover whole leaves and stems", "Yellowing, curling and drying of affected leaves", "Smaller or poorer-quality fruit"],
    prevention: ["Plant resistant varieties where available", "Give plants space for good airflow and sunlight", "Water at the base and avoid wetting leaves late in the day", "Remove old plant debris after harvest"],
    management: ["Remove and dispose of heavily infected leaves", "Ask your local agricultural officer about approved protective treatments", "Keep plants well watered and fed to reduce stress", "Check plants regularly; the disease spreads quickly once established"],
    severity_typical: "Moderate",
    season: "Warm days with humid conditions and poor airflow",
    spreads_by: ["Wind-blown spores", "Infected plant debris"],
    image_url: null,
  },
  {
    id: 8,
    crop: "Tomato",
    disease: "Septoria Leaf Spot",
    is_healthy: false,
    description: "A fungal disease (Septoria lycopersici) that causes many small spots with dark edges on tomato leaves, usually starting on the lowest leaves. Severe cases cause heavy leaf loss and sunscald on fruit.",
    symptoms: ["Many small, round spots with dark borders and pale grey centres", "Tiny dark dots inside the spots", "Yellowing and dropping of lower leaves first", "Fruit exposed to sun after leaf loss"],
    prevention: ["Rotate crops and avoid tomato in the same plot for 2 to 3 years", "Water at the base and avoid wetting leaves", "Mulch to stop soil splashing onto leaves", "Stake and prune plants for airflow"],
    management: ["Remove and destroy infected lower leaves", "Ask your local agricultural officer about approved protective treatments", "Clear plant debris at the end of the season", "Avoid working among plants when the leaves are wet"],
    severity_typical: "Moderate",
    season: "Warm, wet and humid weather",
    spreads_by: ["Rain splash", "Infected plant debris", "Contaminated tools"],
    image_url: null,
  },
]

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
// MOCK ONLY - the real backend hashes passwords.
export const DEMO_PASSWORD = 'Demo@1234'

const DAY_MS = 86_400_000

/** [diseaseId, confidence, daysAgo] - oldest first so ids ascend with time. */
const SEED_SCANS: [number, number, number][] = [
  [6, 0.93, 29], // Tomato Late Blight
  [2, 0.88, 27], // Tomato Yellow Leaf Curl Virus
  [1, 0.91, 25], // Orange Citrus Greening
  [3, 0.96, 23], // Soybean Healthy
  [7, 0.94, 21], // Squash Powdery Mildew
  [5, 0.58, 19], // Tomato Bacterial Spot (uncertain)
  [3, 0.97, 16], // Soybean Healthy
  [4, 0.84, 14], // Peach Bacterial Spot
  [8, 0.79, 11], // Tomato Septoria Leaf Spot
  [1, 0.66, 9], // Orange Citrus Greening (uncertain)
  [6, 0.92, 6], // Tomato Late Blight
  [2, 0.81, 4], // Tomato Yellow Leaf Curl Virus
  [3, 0.95, 2], // Soybean Healthy
  [4, 0.52, 0.12], // Peach Bacterial Spot (uncertain, ~3 hours ago)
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

export function buildDemoUser(now: number, scenario: DemoScenario = 'active') {
  const base = {
    id: 1,
    name: 'Demo Farmer',
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    phone: null,
    profile_photo_url: null,
  }
  if (scenario === 'fresh') {
    // A brand-new account: no data and onboarded=false, so ProtectedRoute sends it to /welcome.
    return {
      ...base,
      location: null,
      preferred_crops: [] as string[],
      created_at: new Date(now).toISOString(),
      last_login_at: null,
      onboarded: false,
    }
  }
  if (scenario === 'power') {
    return {
      ...base,
      location: 'Kolkata, West Bengal',
      preferred_crops: ['Tomato', 'Orange', 'Soybean', 'Peach'],
      created_at: new Date(now - 120 * DAY_MS).toISOString(),
      last_login_at: new Date(now - DAY_MS / 4).toISOString(),
      onboarded: true,
    }
  }
  return {
    ...base,
    location: 'Kolkata, West Bengal',
    preferred_crops: ['Tomato', 'Orange'],
    created_at: new Date(now - 45 * DAY_MS).toISOString(),
    last_login_at: new Date(now - DAY_MS).toISOString(),
    onboarded: true, // the demo account never sees the welcome wizard
  }
}

// ---------- demo scenarios (seeded, deterministic) ----------

/** Same rules the mock /predict handler uses, so seeded scans look like freshly made ones. */
export function severityFor(disease: Disease, confidence: number): PredictionSeverity {
  if (disease.is_healthy) return 'none'
  return confidence >= 0.85 ? 'low' : confidence >= 0.65 ? 'moderate' : 'high'
}

export function alternativesFor(disease: Disease, confidence: number): { disease: string; confidence: number }[] {
  return DISEASES
    .filter((c) => c.crop === disease.crop && c.disease !== disease.disease)
    .slice(0, 2)
    .map((c, i) => ({ disease: c.disease, confidence: Math.round(confidence * (i === 0 ? 0.7 : 0.45) * 10_000) / 10_000 }))
}

const POWER_SEED = 0x0c0ca7e5
export const POWER_SCAN_COUNT = 64
export const POWER_SPAN_DAYS = 90

type FieldSeed = Omit<CropField, 'created_at' | 'updated_at' | 'last_scan_at'> & { user_id: number }

/** The five fields of the Power user. Every field has scans; squash scans are deliberately not tied to a field. */
export const POWER_FIELDS: FieldSeed[] = [
  { id: 1, user_id: 1, name: 'North Tomato Field', crop: 'Tomato', area: 2.5, location: 'North Farm', health_status: 'unknown' },
  { id: 2, user_id: 1, name: 'Greenhouse Tomatoes', crop: 'Tomato', area: 0.6, location: 'Home Plot', health_status: 'unknown' },
  { id: 3, user_id: 1, name: 'Orange Orchard', crop: 'Orange', area: 1.8, location: 'East Farm', health_status: 'unknown' },
  { id: 4, user_id: 1, name: 'Soybean Plot', crop: 'Soybean', area: 3, location: 'South Farm', health_status: 'unknown' },
  { id: 5, user_id: 1, name: 'Peach Orchard', crop: 'Peach', area: 1.2, location: 'West Farm', health_status: 'unknown' },
]

const POWER_TAGS = ['needs-recheck', 'sprayed', 'north-block', 'after-rain', 'sent-to-officer', 'monsoon', 'seedlings', 'follow-up', 'irrigation']
const POWER_NOTES = [
  'Spotted after two days of rain. Rechecking Friday.',
  'Lower leaves only so far. Removed them and bagged them.',
  'Compared with last week: spreading to the next row.',
  'Showed this to the local agriculture officer.',
  'Looks better after clearing the weeds around the base.',
  'Photo taken at 7am in shade, so colours may be off.',
  'New seedlings from the same nursery batch, watching closely.',
  'Isolated the plot and stopped overhead watering.',
  'Single leaf, rest of the plant looks fine.',
]

function powerFieldFor(rng: ReturnType<typeof createRng>): FieldSeed | null {
  const choice = pickWeighted(rng, [
    [1, 0.3], [2, 0.18], [3, 0.17], [4, 0.15], [5, 0.12], [0, 0.08], // 0 = squash scan, not tied to a field
  ] as const)
  return POWER_FIELDS.find((f) => f.id === choice) ?? null
}

function powerDiseaseFor(crop: string, daysAgo: number, rng: ReturnType<typeof createRng>): Disease {
  const options = DISEASES.filter((d) => d.crop === crop)
  if (options.length === 1) return options[0]!
  // Tomato storyline: a Late Blight outbreak in the last three weeks, quieter before that.
  return pickWeighted(rng, options.map((d) => [d, d.disease === 'Late Blight' ? (daysAgo < 21 ? 5 : 1) : 2] as const))
}

export function buildPowerPredictions(now: number): (Prediction & { user_id: number })[] {
  const rng = createRng(POWER_SEED)

  // Days ago: skewed towards recent, with the first and last scan pinned so the span is a true 90 days.
  const days = Array.from({ length: POWER_SCAN_COUNT }, () => (POWER_SPAN_DAYS - 2) * Math.pow(rng(), 1.5))
  days[0] = POWER_SPAN_DAYS - 1.5
  days[days.length - 1] = 0.1
  days.sort((a, b) => b - a) // oldest first so ids ascend with time

  return days.map((daysAgo, i) => {
    const field = powerFieldFor(rng)
    const crop = field?.crop ?? 'Squash'
    const disease = powerDiseaseFor(crop, daysAgo, rng)
    const uncertain = !disease.is_healthy && rng() < 0.12
    const confidence = Math.round((uncertain
      ? randRange(rng, 0.41, 0.69)
      : disease.is_healthy ? randRange(rng, 0.9, 0.99) : randRange(rng, 0.78, 0.98)) * 10_000) / 10_000

    const tags = rng() < 0.45 ? pickMany(rng, POWER_TAGS, randInt(rng, 1, 3)) : []
    const note = rng() < 0.3 ? pick(rng, POWER_NOTES) : ''
    const bookmarked = rng() < 0.1

    return {
      id: i + 1,
      user_id: 1,
      field_id: field?.id ?? null,
      crop: disease.crop,
      disease: disease.disease,
      confidence,
      is_confident: confidence >= CONFIDENCE_THRESHOLD,
      image_url: null,
      created_at: new Date(now - Math.max(0.05, daysAgo) * DAY_MS).toISOString(),
      disease_info: toDiseaseInfo(disease),
      severity: severityFor(disease, confidence),
      alternatives: alternativesFor(disease, confidence),
      treatment_completed: [],
      is_bookmarked: bookmarked,
      note,
      tags,
    }
  })
}

export function buildScenarioPredictions(scenario: DemoScenario, now: number): (Prediction & { user_id: number })[] {
  if (scenario === 'fresh') return []
  if (scenario === 'power') return buildPowerPredictions(now)
  return buildSeedPredictions(now)
}
