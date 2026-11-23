export type ApproximatePoint = { latitude: number; longitude: number };

export function toApproximatePoint(latitude: number, longitude: number): ApproximatePoint {
  return { latitude, longitude };
}
