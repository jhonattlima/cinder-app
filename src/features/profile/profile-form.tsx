export type ProfileFields = {
  alias: string;
  latitude: string;
  longitude: string;
  radiusMeters: string;
};

export function validateProfileFields(_fields: ProfileFields): Record<string, string> {
  return {};
}
