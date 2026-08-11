import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../lib/supabaseClient';
import { apiFetch } from '../lib/apiClient';
import Layout from '../components/Layout';
import { theme } from '../lib/theme';

export default function Admin() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [status, setStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user;
      setUser(u || null);
      const adminEmail = process.env.NEXT_PUBLIC_ADMIN_EMAIL;
      if (!u || !adminEmail || u.email?.toLowerCase() !== adminEmail.toLowerCase()) {
        router.replace('/');
      }
    });
  }, [router]);

  const invite = async (e) => {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    try {
      await apiFetch('/api/admin/invite', { method: 'POST', body: { email, displayName } });
      setStatus({ ok: true, msg: `Invited ${email}.` });
      setEmail(''); setDisplayName('');
    } catch (err) {
      setStatus({ ok: false, msg: err.message });
    }
    setLoading(false);
  };

  if (!user) return null;

  return (
    <Layout user={user} tracks={[]}>
      <div style={s.card}>
        <div style={s.eyebrow}>Admin</div>
        <h2 style={s.h2}>Invite a friend</h2>
        <form style={s.form} onSubmit={invite}>
          <input style={s.input} type="email" placeholder="Their email" value={email}
            onChange={e => setEmail(e.target.value)} required />
          <input style={s.input} placeholder="Display name (optional)" value={displayName}
            onChange={e => setDisplayName(e.target.value)} />
          <button style={s.btn} type="submit" disabled={loading}>{loading ? 'Inviting…' : 'Send invite'}</button>
        </form>
        {status && <div style={{ color: status.ok ? theme.color.success : theme.color.danger, fontSize: 13, marginTop: 10 }}>{status.msg}</div>}
        <p style={s.hint}>They'll get an email with a temporary password and a link to sign in. They start with no tracks — they can add their own from the dashboard.</p>
      </div>
    </Layout>
  );
}

const s = {
  card: { background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, padding: '22px 24px' },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, fontFamily: theme.font.mono },
  h2: { fontFamily: theme.font.heading, fontSize: 20, margin: '4px 0 16px' },
  form: { display: 'flex', gap: 8, flexWrap: 'wrap' },
  input: { flex: 1, minWidth: 200, padding: '10px 12px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, fontSize: 14 },
  btn: { background: theme.color.dark, color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '10px 18px', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' },
  hint: { fontSize: 12, color: theme.color.textMuted, marginTop: 14, lineHeight: 1.5 }
};
