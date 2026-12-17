/**
 * The Prediction contract has no `is_healthy` field (only the /diseases list does), and every
 * "healthy" class is named exactly "Healthy" (e.g. "Tomato / Healthy"). Revisit if class names change.
 */
export function isHealthyDisease(disease: string): boolean {
  return disease.trim().toLowerCase() === 'healthy'
}
