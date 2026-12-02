/**
 * The Phase 1 authentication slice does not use native animations or native
 * screen transitions. Keep those optional native packages out of the local
 * development client while the Android toolchain is being validated.
 */
module.exports = {
  dependencies: {
    'react-native-reanimated': { platforms: { android: null } },
    'react-native-screens': { platforms: { android: null } },
  },
};
