import { useRouter } from 'next/router';
import Link from 'next/link';
import { supabase } from '../lib/supabaseClient';
import { theme } from '../lib/theme';
import { groupTracks } from '../lib/trackGroups';

export default function Layout({ user, tracks = [], children }) {
  const router = useRouter();
  const isAdmin = user && process.env.NEXT_PUBLIC_ADMIN_EMAIL &&
    user.email?.toLowerCase() === process.env.NEXT_PUBLIC_ADMIN_EMAIL.toLowerCase();

  const { jobs, fitness, selfImprovement } = groupTracks(tracks);
  const selfImprovementIds = new Set(selfImprovement.map(t => t.id));
  const activeId = router.query.id;

  const signOut = async () => {
    await supabase.auth.signOut();
    router.replace('/login');
  };

  return (
    <div className="app-shell">
      <aside className="app-sidebar" style={s.sidebar}>
        <Link href="/" style={s.brand}>
          <span style={s.brandMark}>◈</span>
          <span className="brand-text">
            <div style={s.brandTitle}>Life Tracker</div>
            <div style={s.brandDate}>{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</div>
          </span>
        </Link>

        <nav className="sidebar-nav" style={s.nav}>
          <NavItem href="/" active={router.pathname === '/'} icon="◫" label="Dashboard" />
          {jobs && <NavItem href={`/track/${jobs.id}`} active={activeId === jobs.id} icon={jobs.emoji} label="Job Search" color={jobs.color} />}
          {fitness && <NavItem href={`/track/${fitness.id}`} active={activeId === fitness.id} icon={fitness.emoji} label="Fitness" color={fitness.color} />}
          {selfImprovement.length > 0 && (
            <NavItem href="/self-improvement" active={router.pathname === '/self-improvement' || selfImprovementIds.has(activeId)} icon="🌱" label="Self Improvement" />
          )}
          {isAdmin && <NavItem href="/admin" active={router.pathname === '/admin'} icon="+" label="Invite" />}
        </nav>

        <div className="sidebar-footer" style={s.sidebarFooter}>
          <div style={s.userEmail} title={user?.email}>{user?.email}</div>
          <button className="btn-hover" style={s.signOutBtn} onClick={signOut}>Sign out</button>
        </div>
      </aside>

      <main style={s.main}>
        <div style={s.mainInner}>{children}</div>
      </main>
    </div>
  );
}

function NavItem({ href, active, icon, label, color }) {
  return (
    <Link href={href} className="nav-item" style={{ ...s.navItem, ...(active ? { background: color || theme.color.dark, color: '#fff' } : {}) }}>
      <span style={s.navIcon}>{icon}</span>
      <span>{label}</span>
    </Link>
  );
}

const s = {
  sidebar: { width: 232, borderRight: `1px solid ${theme.color.border}`, background: theme.color.surface, padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 28, position: 'sticky', top: 0, height: '100vh' },
  brand: { display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: theme.color.text, padding: '0 6px' },
  brandMark: { fontSize: 20, color: theme.color.dark },
  brandTitle: { fontFamily: theme.font.heading, fontSize: 15, fontWeight: 700 },
  brandDate: { fontSize: 10.5, color: theme.color.textMuted, fontFamily: theme.font.mono, letterSpacing: '.04em' },
  nav: { display: 'flex', flexDirection: 'column', gap: 3, flex: 1 },
  navItem: { display: 'flex', alignItems: 'center', gap: 11, padding: '10px 12px', borderRadius: theme.radius.sm, textDecoration: 'none', color: theme.color.textMuted, fontSize: 13.5, fontWeight: 600 },
  navIcon: { fontSize: 15, width: 18, textAlign: 'center', flexShrink: 0 },
  sidebarFooter: { borderTop: `1px solid ${theme.color.borderSoft}`, paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 8 },
  userEmail: { fontSize: 11, color: theme.color.textMuted, fontFamily: theme.font.mono, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  signOutBtn: { border: `1px solid ${theme.color.border}`, background: theme.color.bg, borderRadius: theme.radius.sm, padding: '8px 12px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' },
  main: { flex: 1, minWidth: 0 },
  mainInner: { maxWidth: 880, margin: '0 auto', padding: '32px 28px 60px' }
};
