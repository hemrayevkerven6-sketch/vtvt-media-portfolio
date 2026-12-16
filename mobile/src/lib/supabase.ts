import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SupabaseConfig } from './config';

let client: SupabaseClient | null = null;

export function initClient(config: SupabaseConfig): SupabaseClient {
  if (client) return client;
  client = createClient(config.url.trim().replace(/\/$/, ''), config.anonKey.trim(), {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}

export function db(): SupabaseClient {
  if (!client) throw new Error('Supabase is not configured yet.');
  return client;
}

export function resetClient(): void {
  client = null;
}
