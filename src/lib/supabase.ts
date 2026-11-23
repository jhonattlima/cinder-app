import 'react-native-url-polyfill/auto';
import * as SecureStore from 'expo-secure-store';
import { createClient } from '@supabase/supabase-js';

import { getPublicSupabaseConfig } from './env';
import type { Database } from '../types/database.types';

const secureStoreAdapter = {
  getItem: (key: string) => SecureStore.getItemAsync(key),
  setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
  removeItem: (key: string) => SecureStore.deleteItemAsync(key),
};

const config = getPublicSupabaseConfig();

export const supabase = config
  ? createClient<Database>(config.url, config.publishableKey, {
      auth: { storage: secureStoreAdapter, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
  : null;
