import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { SupabaseConfig } from '../lib/config';
import { useTheme } from '../lib/theme';

interface Props {
  onConnected: (config: SupabaseConfig) => Promise<void>;
}

export function ConnectScreen({ onConnected }: Props) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const [url, setUrl] = useState('');
  const [anonKey, setAnonKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function connect() {
    const cleanUrl = url.trim().replace(/\/$/, '');
    const cleanKey = anonKey.trim();
    if (!/^https?:\/\//.test(cleanUrl)) {
      setError('The project URL must start with http:// or https://');
      return;
    }
    if (cleanKey.length < 20) {
      setError('That anon key looks too short.');
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const response = await fetch(`${cleanUrl}/rest/v1/notes?select=id&limit=1`, {
        headers: { apikey: cleanKey, Authorization: `Bearer ${cleanKey}` },
        signal: controller.signal,
      });
      clearTimeout(timer);

      if (response.status === 401 || response.status === 403) {
        throw new Error('The anon key was rejected by Supabase.');
      }
      if (!response.ok && response.status !== 404) {
        throw new Error(`Supabase replied with ${response.status}.`);
      }

      await onConnected({ url: cleanUrl, anonKey: cleanKey });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'Could not reach that Supabase project. Check the URL and the network.',
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.logo}>
            <Text style={styles.logoText}>KH</Text>
          </View>
          <Text style={styles.title}>KERVEN Notes</Text>
          <Text style={styles.subtitle}>
            Connect the app to your Supabase project once, then sign in with your owner account.
          </Text>

          <Text style={styles.label}>Project URL</Text>
          <TextInput
            style={styles.input}
            value={url}
            onChangeText={setUrl}
            placeholder="https://xxxx.supabase.co"
            placeholderTextColor={theme.faint}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
          />

          <Text style={styles.label}>Anon key</Text>
          <TextInput
            style={[styles.input, styles.multiline]}
            value={anonKey}
            onChangeText={setAnonKey}
            placeholder="eyJhbGciOi…"
            placeholderTextColor={theme.faint}
            autoCapitalize="none"
            autoCorrect={false}
            multiline
          />
          <Text style={styles.hint}>
            Supabase dashboard → Project Settings → API → Project URL and anon public key.
          </Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <TouchableOpacity
            style={[styles.button, busy && styles.buttonDisabled]}
            onPress={connect}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy ? (
              <ActivityIndicator color={theme.onBrand} />
            ) : (
              <Text style={styles.buttonText}>Connect</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (theme: ReturnType<typeof useTheme>) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: theme.bg },
    content: { padding: 24, paddingTop: 48, flexGrow: 1, justifyContent: 'center' },
    logo: {
      width: 56,
      height: 56,
      borderRadius: 16,
      backgroundColor: theme.brand,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: 20,
      alignSelf: 'center',
    },
    logoText: { color: theme.onBrand, fontSize: 19, fontWeight: '800', letterSpacing: -0.5 },
    title: {
      fontSize: 28,
      fontWeight: '800',
      letterSpacing: -0.8,
      color: theme.text,
      textAlign: 'center',
    },
    subtitle: {
      fontSize: 15,
      lineHeight: 22,
      color: theme.muted,
      textAlign: 'center',
      marginTop: 10,
      marginBottom: 28,
    },
    label: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 1,
      textTransform: 'uppercase',
      color: theme.faint,
      marginBottom: 6,
      marginTop: 14,
    },
    input: {
      backgroundColor: theme.card,
      borderWidth: 1,
      borderColor: theme.border,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 13,
      fontSize: 16,
      color: theme.text,
    },
    multiline: { minHeight: 86, textAlignVertical: 'top' },
    hint: { fontSize: 12, color: theme.faint, marginTop: 8, lineHeight: 17 },
    error: {
      marginTop: 16,
      padding: 12,
      borderRadius: 10,
      backgroundColor: theme.dark ? 'rgba(248,113,113,0.12)' : '#fef2f2',
      color: theme.danger,
      fontSize: 13,
    },
    button: {
      marginTop: 24,
      backgroundColor: theme.brand,
      borderRadius: 14,
      paddingVertical: 15,
      alignItems: 'center',
    },
    buttonDisabled: { opacity: 0.6 },
    buttonText: { color: theme.onBrand, fontSize: 16, fontWeight: '700' },
  });
