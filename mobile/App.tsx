import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import type { Session } from '@supabase/supabase-js';
import { clearConfig, loadConfig, saveConfig, type SupabaseConfig } from './src/lib/config';
import { db, initClient, resetClient } from './src/lib/supabase';
import { createNote } from './src/lib/notes';
import { ConnectScreen } from './src/screens/ConnectScreen';
import { LoginScreen } from './src/screens/LoginScreen';
import { NotesScreen } from './src/screens/NotesScreen';
import { EditorScreen } from './src/screens/EditorScreen';
import { useTheme } from './src/lib/theme';

type Route = { name: 'list' } | { name: 'note'; id: string };

export default function App() {
  const theme = useTheme();

  const [ready, setReady] = useState(false);
  const [config, setConfig] = useState<SupabaseConfig | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [route, setRoute] = useState<Route>({ name: 'list' });
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    void (async () => {
      const loaded = await loadConfig();
      if (loaded) initClient(loaded);
      setConfig(loaded);
      setReady(true);
    })();
  }, []);

  useEffect(() => {
    if (!config) return undefined;
    const client = initClient(config);

    void client.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = client.auth.onAuthStateChange((_event, next) => setSession(next));

    return () => data.subscription.unsubscribe();
  }, [config]);

  const connect = useCallback(async (next: SupabaseConfig) => {
    await saveConfig(next);
    resetClient();
    initClient(next);
    setConfig(next);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await db().auth.signOut();
    } catch {
      /* ignore */
    }
    setSession(null);
    setRoute({ name: 'list' });
  }, []);

  const changeServer = useCallback(async () => {
    Alert.alert('Change server', 'You will be signed out and asked for the new project details.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Change',
        style: 'destructive',
        onPress: async () => {
          try {
            await db().auth.signOut();
          } catch {
            /* ignore */
          }
          await clearConfig();
          resetClient();
          setSession(null);
          setConfig(null);
          setRoute({ name: 'list' });
        },
      },
    ]);
  }, []);

  const create = useCallback(async () => {
    if (!session) return;
    try {
      const note = await createNote(session.user.id);
      setRoute({ name: 'note', id: note.id });
    } catch (caught) {
      Alert.alert('New note', caught instanceof Error ? caught.message : 'Could not create a note.');
    }
  }, [session]);

  const closeEditor = useCallback((changed: boolean) => {
    setRoute({ name: 'list' });
    if (changed) setRefreshToken((value) => value + 1);
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {!ready ? (
        <View style={[styles.loading, { backgroundColor: theme.bg }]}>
          <ActivityIndicator color={theme.brand} />
        </View>
      ) : !config ? (
        <ConnectScreen onConnected={connect} />
      ) : !session ? (
        <LoginScreen serverUrl={config.url} onChangeServer={changeServer} />
      ) : route.name === 'note' ? (
        <EditorScreen noteId={route.id} ownerId={session.user.id} onClose={closeEditor} />
      ) : (
        <NotesScreen
          onOpen={(id) => setRoute({ name: 'note', id })}
          onCreate={() => void create()}
          onSignOut={() => void signOut()}
          onChangeServer={changeServer}
          refreshToken={refreshToken}
        />
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
