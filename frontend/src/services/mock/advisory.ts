import type { AdvisoryForecastDay, DiseaseRisk, WeatherAdvisory } from '@/types/advisory'

function hashLocation(value: string): number {
  // FNV-1a: stable 32-bit hash, independent of the browser session.
  let hash = 2166136261
  for (const char of value.trim().toLowerCase()) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function dateAtOffset(offset: number): Date {
  const date = new Date()
  date.setHours(12, 0, 0, 0)
  date.setDate(date.getDate() + offset)
  return date
}

function weatherCondition(seed: number): string {
  return ['Sunny', 'Partly cloudy', 'Cloudy', 'Light rain', 'Windy'][seed % 5]
}

function buildRisks(temp: number, humidity: number): DiseaseRisk[] {
  const warmAndHumid = humidity > 80 && temp >= 18
  const dryAndHot = humidity < 45 && temp >= 30

  return [
    {
      id: 'late-blight',
      label: 'Late Blight',
      level: warmAndHumid ? 'high' : humidity > 65 ? 'moderate' : 'low',
      reason: warmAndHumid
        ? 'Illustrative conditions: warm temperatures and humidity above 80% can favour late blight development.'
        : humidity > 65
          ? 'Moderate humidity may support disease development when other favourable conditions occur.'
          : 'The sample humidity is not especially favourable for late blight development.'
    },
    {
      id: 'early-blight',
      label: 'Early Blight',
      level: dryAndHot ? 'low' : humidity > 70 && temp >= 20 ? 'moderate' : 'low',
      reason: dryAndHot
        ? 'The sample conditions are hot and dry, suggesting lower fungal risk.'
        : humidity > 70 && temp >= 20
          ? 'Warm conditions and elevated humidity may support early blight under suitable crop and leaf conditions.'
          : 'The sample conditions indicate a lower general early blight risk.'
    },
    {
      id: 'bacterial-spot',
      label: 'Bacterial Spot',
      level: humidity > 85 && temp >= 24 ? 'moderate' : 'low',
      reason: humidity > 85 && temp >= 24
        ? 'Warm, very humid sample conditions may favour bacterial disease spread.'
        : 'The sample conditions do not strongly indicate increased bacterial spot risk.'
    }
  ]
}

// MOCK — replace with a real weather API behind the backend.
export function createMockAdvisory(location: string): WeatherAdvisory {
  const normalized = location.trim()
  const seed = hashLocation(normalized)
  const temp = 19 + (seed % 1700) / 100
  const humidity = 30 + ((seed >>> 8) % 66)

  const forecast: AdvisoryForecastDay[] = Array.from({ length: 5 }, (_, index) => {
    const daySeed = (seed + Math.imul(index + 1, 2654435761)) >>> 0
    const variation = (daySeed % 9) - 4
    const high = Math.round(temp + variation + 2)
    return {
      date: dateAtOffset(index + 1).toISOString().slice(0, 10),
      day: dateAtOffset(index + 1).toLocaleDateString('en-IN', { weekday: 'short' }),
      condition: weatherCondition(daySeed),
      high_c: high,
      low_c: high - 5 - (daySeed % 4)
    }
  })

  return {
    location: normalized,
    generated_at: new Date().toISOString(),
    current: {
      condition: weatherCondition(seed >>> 3),
      temp_c: Math.round(temp),
      humidity
    },
    forecast,
    disease_risk: buildRisks(Math.round(temp), humidity)
  }
}