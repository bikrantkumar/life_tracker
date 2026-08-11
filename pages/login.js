import { useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';
import { theme } from '../lib/theme';

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) { setError(error.message); return; }
    router.replace('/');
  };

  return (
    <div style={s.wrap}>
      <form style={s.card} onSubmit={submit}>
        <div style={s.eyebrow}>Bikrant Life Tracker</div>
        <h1 style={s.h1}>Sign in</h1>
        <input style={s.input} type="email" placeholder="Email" value={email}
          onChange={e => setEmail(e.target.value)} autoFocus required />
        <input style={s.input} type="password" placeholder="Password" value={password}
          onChange={e => setPassword(e.target.value)} required />
        {error && <div style={s.error}>{error}</div>}
        <button style={s.btn} type="submit" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</button>
        <div style={s.hint}>Invite-only — ask Bikrant if you don't have an account.</div>
      </form>
    </div>
  );
}

const s = {
  wrap: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: theme.color.bg, fontFamily: theme.font.body, padding: 20 },
  card: { width: 340, background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, padding: '28px 26px', display: 'flex', flexDirection: 'column', gap: 12 },
  eyebrow: { fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, fontFamily: theme.font.mono },
  h1: { fontFamily: theme.font.heading, fontSize: 24, margin: '2px 0 10px', color: theme.color.text },
  input: { padding: '11px 13px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, fontSize: 14, fontFamily: theme.font.body },
  btn: { background: theme.color.dark, color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '11px 16px', fontWeight: 600, fontSize: 14, cursor: 'pointer', marginTop: 4 },
  error: { color: theme.color.danger, fontSize: 12.5 },
  hint: { fontSize: 11.5, color: theme.color.textFaint, textAlign: 'center', marginTop: 6, fontFamily: theme.font.mono }
};
