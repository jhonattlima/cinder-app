import * as Location from 'expo-location';

export type ApproximatePoint = { latitude: number; longitude: number };

export function toApproximatePoint(latitude: number, longitude: number): ApproximatePoint {
  return { latitude: Math.round(latitude * 100) / 100, longitude: Math.round(longitude * 100) / 100 };
}

export type LocationAssistResult = { ok: true; point: ApproximatePoint } | { ok: false; message: string };

/** Requests foreground permission only after the user explicitly chooses to save. */
export async function requestOneTimeApproximatePoint(): Promise<LocationAssistResult> {
  try {
    if (!(await Location.hasServicesEnabledAsync())) {
      return { ok: false, message: 'Ative a localização do aparelho e tente novamente.' };
    }
    const permission = await Location.requestForegroundPermissionsAsync();
    if (permission.status !== 'granted') {
      return { ok: false, message: 'Permita o acesso à localização nas configurações do aparelho e tente novamente.' };
    }
    const fix = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    return { ok: true, point: toApproximatePoint(fix.coords.latitude, fix.coords.longitude) };
  } catch {
    return { ok: false, message: 'Não foi possível obter sua localização. Verifique o aparelho e tente novamente.' };
  }
}
