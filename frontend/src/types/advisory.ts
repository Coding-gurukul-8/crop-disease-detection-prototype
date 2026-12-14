export type RiskLevel = 'low' | 'moderate' | 'high'

export interface AdvisoryCondition {
  condition: string
  temp_c: number
  humidity: number
}

export interface AdvisoryForecastDay {
  date: string
  day: string
  condition: string
  high_c: number
  low_c: number
}

export interface DiseaseRisk {
  id: string
  label: string
  level: RiskLevel
  reason: string
}

export interface WeatherAdvisory {
  location: string
  generated_at: string
  current: AdvisoryCondition
  forecast: AdvisoryForecastDay[]
  disease_risk: DiseaseRisk[]
}