import type { ConfigContext, ExpoConfig } from 'expo/config';

const variant = process.env.CINDER_BUILD_VARIANT === 'pilot' ? 'pilot' : 'development';
const isPilot = variant === 'pilot';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: isPilot ? 'C-Inder Pilot' : 'C-Inder Dev',
  slug: 'cinder-app',
  scheme: isPilot ? 'cinder-pilot' : 'cinder-dev',
  newArchEnabled: false,
  android: { package: isPilot ? 'br.com.cinder.pilot' : 'br.com.cinder.dev' },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-web-browser',
    'expo-location',
    ['expo-build-properties', { android: { minSdkVersion: 24 } }],
  ],
  experiments: { typedRoutes: true },
});
