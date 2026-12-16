import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'kerven.supabase.config';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

const envUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const envKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export async function loadConfig(): Promise<SupabaseConfig | null> {
  if (envUrl && envKey) return { url: envUrl, anonKey: envKey };
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SupabaseConfig;
    if (parsed?.url && parsed?.anonKey) return parsed;
  } catch {
    /* ignore malformed config */
  }
  return null;
}

export async function saveConfig(config: SupabaseConfig): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(config));
}

export async function clearConfig(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}
