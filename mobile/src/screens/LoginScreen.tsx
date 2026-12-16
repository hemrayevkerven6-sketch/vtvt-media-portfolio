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
import { db } from '../lib/supabase';
import { useTheme } from '../lib/theme';

interface Props {
  serverUrl: string;
  onChangeServer: () => void;
}

export function LoginScreen({ serverUrl, onChangeServer }: Props) {
  const theme = useTheme();
  const styles = makeStyles(theme);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setBusy(true);
    setError(null);
    try {
      const { error: authError } = await db().auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (authError) throw authError;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign-in failed.');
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
          <Text style={styles.subtitle}>Sign in to your private workspace.</Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor={theme.faint}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="emailAddress"
          />

          <Text style={styles.label}>Password</Text>
          <TextInput
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            placeholder="••••••••"
            placeholderTextColor={theme.faint}
            secureTextEntry
            textContentType="password"
            onSubmitEditing={signIn}
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <TouchableOpacity
            style={[styles.button, busy && styles.buttonDisabled]}
            onPress={signIn}
            disabled={busy}
            activeOpacity={0.85}
          >
            {busy ? (
              <ActivityIndicator color={theme.onBrand} />
            ) : (
              <Text style={styles.buttonText}>Sign in</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity onPress={onChangeServer} style={styles.server}>
            <Text style={styles.serverText}>Connected to {serverUrl.replace(/^https?:\/\//, '')}</Text>
            <Text style={styles.serverLink}>Change server</Text>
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
      color: theme.muted,
      textAlign: 'center',
      marginTop: 8,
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
    server: { marginTop: 22, alignItems: 'center' },
    serverText: { fontSize: 12, color: theme.faint },
    serverLink: { fontSize: 13, color: theme.brand, marginTop: 4, fontWeight: '600' },
  });
