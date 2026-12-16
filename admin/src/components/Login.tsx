import { useState } from 'react';
import { supabase } from '../lib/supabase';

interface Props {
  configured: boolean;
}

export function Login({ configured }: Props) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'password' | 'magic'>('password');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      if (mode === 'magic') {
        const { error: authError } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: window.location.origin },
        });
        if (authError) throw authError;
        setNotice('Check your inbox for the sign-in link.');
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
        if (authError) throw authError;
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login">
      <div className="login__card">
        <div className="login__logo">KH</div>
        <h1>KERVEN Admin</h1>
        <p>Private workspace for notes, projects and the public journal.</p>

        {!configured && (
          <div className="form-note" style={{ marginBottom: 16 }}>
            Supabase is not configured. Copy <code>admin/.env.example</code> to{' '}
            <code>admin/.env.local</code> and set the project URL and anon key.
          </div>
        )}

        <form onSubmit={submit}>
          <div className="field">
            <label className="field__label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="input"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>

          {mode === 'password' && (
            <div className="field">
              <label className="field__label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="input"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
              />
            </div>
          )}

          {error && <div className="form-error">{error}</div>}
          {notice && <div className="form-note">{notice}</div>}

          <button className="btn btn--primary" type="submit" disabled={busy}>
            {busy ? 'Signing in…' : mode === 'magic' ? 'Send magic link' : 'Sign in'}
          </button>

          <button
            type="button"
            className="btn btn--ghost btn--sm"
            onClick={() => {
              setMode(mode === 'password' ? 'magic' : 'password');
              setError(null);
              setNotice(null);
            }}
          >
            {mode === 'password' ? 'Use a magic link instead' : 'Use a password instead'}
          </button>
        </form>
      </div>
    </div>
  );
}
