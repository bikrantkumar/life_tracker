import { useRouter } from 'next/router';
import Link from 'next/link';
import { supabase } from '../lib/supabaseClient';
import { theme } from '../lib/theme';

export default function Layout({ user, tracks = [], children }) {
  const router = useRouter();
  const isAdmin = user && process.env.NEXT_PUBLIC_ADMIN_EMAIL &&
    user.email?.toLowerCase() === process.env.NEXT_PUBLIC_ADMIN_EMAIL.toLowerCase();

  const signOut = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <Link href="/" style={s.brand}>
          <div style={s.eyebrow}>Life Tracker</div>
          <div style={s.headerSub}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </Link>
        <div style={s.headerRight}>
          {isAdmin && <Link href="/admin" style={s.textBtn}>Invite</Link>}
          <span style={s.userEmail}>{user?.email}</span>
          <button style={s.lockBtn} onClick={signOut}>Sign out</button>
        </div>
      </div>

      <div style={s.nav}>
        <Link href="/" style={{ ...s.navBtn, ...(router.pathname === '/' ? s.navBtnActive : {}) }}>Dashboard</Link>
        {tracks.map(t => (
          <Link key={t.id} href={`/track/${t.id}`}
            style={{ ...s.navBtn, ...(router.query.id === t.id ? { background: t.color, color: '#fff', borderColor: t.color } : {}) }}>
            {t.emoji} {t.label}
          </Link>
        ))}
      </div>

      {children}
    </div>
  );
}

const s = {
  wrap: { maxWidth: 980, margin: '0 auto', padding: '28px 20px 60px' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 18 },
  brand: { textDecoration: 'none', color: theme.color.text },
  eyebrow: { fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, fontFamily: theme.font.mono },
  headerSub: { fontFamily: theme.font.heading, fontSize: 20, fontWeight: 600, marginTop: 2 },
  headerRight: { display: 'flex', alignItems: 'center', gap: 12 },
  userEmail: { fontSize: 12, color: theme.color.textMuted, fontFamily: theme.font.mono },
  textBtn: { fontSize: 12.5, fontWeight: 600, color: theme.color.text, textDecoration: 'none' },
  lockBtn: { border: `1px solid ${theme.color.border}`, background: theme.color.surface, borderRadius: theme.radius.sm, padding: '8px 14px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' },
  nav: { display: 'flex', gap: 6, marginBottom: 22, flexWrap: 'wrap' },
  navBtn: { fontWeight: 600, fontSize: 13, padding: '9px 14px', borderRadius: theme.radius.sm, border: `1px solid ${theme.color.border}`, background: theme.color.surface, color: theme.color.textMuted, cursor: 'pointer', textDecoration: 'none', display: 'inline-block' },
  navBtnActive: { background: theme.color.dark, color: '#fff', borderColor: theme.color.dark }
};
