import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabaseClient';
import { apiFetch } from '../lib/apiClient';
import Layout from '../components/Layout';
import TrackForm from '../components/TrackForm';
import Heatmap from '../components/Heatmap';
import { summarizeTrack, activityCounts } from '../lib/stats';
import { getFollowups } from '../lib/followups';
import { theme } from '../lib/theme';

function todayIso() { return new Date().toISOString().slice(0, 10); }

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
  }, []);

  useEffect(() => {
    apiFetch('/api/tracks').then(d => { setTracks(d.tracks); setLoaded(true); });
  }, []);

  const createTrack = async (payload) => {
    const { track } = await apiFetch('/api/tracks', { method: 'POST', body: payload });
    setTracks(t => [...t, track]);
    setShowForm(false);
  };

  const toggleChecklistItem = async (track, itemId) => {
    const today = todayIso();
    const log = track.data.log || {};
    const todayLog = { ...(log[today] || {}), [itemId]: !log[today]?.[itemId] };
    const nextData = { ...track.data, log: { ...log, [today]: todayLog } };
    const { track: updated } = await apiFetch(`/api/tracks/${track.id}`, { method: 'PATCH', body: { data: nextData } });
    setTracks(ts => ts.map(t => t.id === track.id ? updated : t));
  };

  if (!user || !loaded) return null;

  const counts = activityCounts(tracks);
  const todayChecklistItems = [];
  tracks.filter(t => t.entry_type === 'checklist').forEach(t => {
    const today = todayIso();
    const todayLog = (t.data.log || {})[today] || {};
    (t.data.items || []).forEach(item => {
      if (!todayLog[item.id]) todayChecklistItems.push({ track: t, item });
    });
  });

  const jobsTrack = tracks.find(t => t.entry_type === 'jobs');
  const jobFollowups = jobsTrack ? getFollowups(jobsTrack.data) : [];

  return (
    <Layout user={user} tracks={tracks}>
      <div style={s.topRow}>
        <h1 style={s.h1}>Dashboard</h1>
        <button style={s.addBtn} onClick={() => setShowForm(v => !v)}>{showForm ? 'Cancel' : '+ Add track'}</button>
      </div>

      {showForm && <TrackForm onSubmit={createTrack} onCancel={() => setShowForm(false)} />}

      {tracks.length > 0 && (
        <section style={s.section}>
          <div style={s.eyebrow}>Last 12 weeks</div>
          <h2 style={s.h2}>Activity</h2>
          <Heatmap counts={counts} weeks={12} />
        </section>
      )}

      {(todayChecklistItems.length > 0 || jobFollowups.length > 0) && (
        <section style={s.section}>
          <div style={s.eyebrow}>Today</div>
          <h2 style={s.h2}>Still to do</h2>
          {todayChecklistItems.map(({ track, item }) => (
            <div key={track.id + item.id} style={s.todoRow}>
              <input type="checkbox" onChange={() => toggleChecklistItem(track, item.id)} style={{ accentColor: track.color }} />
              <span style={s.todoLabel}>{item.label}</span>
              <span style={{ ...s.todoTag, color: track.color }}>{track.emoji} {track.label}</span>
            </div>
          ))}
          {jobFollowups.map(f => (
            <Link key={f.kind + f.id} href={`/track/${jobsTrack.id}`} style={s.followupLink}>
              <div style={s.todoRow}>
                <span style={{ ...s.followupDot, background: jobsTrack.color }} />
                <span style={s.todoLabel}>{f.label} — <span style={{ color: theme.color.textMuted }}>{f.reason}</span></span>
                <span style={{ ...s.todoTag, color: jobsTrack.color }}>{jobsTrack.emoji} {jobsTrack.label}</span>
              </div>
            </Link>
          ))}
        </section>
      )}

      {tracks.length === 0 && !showForm && (
        <div style={s.empty}>No tracks yet — add your first one above.</div>
      )}

      <div style={s.grid}>
        {tracks.map(track => {
          const summary = summarizeTrack(track);
          return (
            <Link key={track.id} href={`/track/${track.id}`} style={s.card}>
              <div style={{ ...s.cardTop, background: track.color }}>
                <span>{track.emoji} {track.label}</span>
                {summary.streak > 0 && <span style={s.streakBadge}>🔥 {summary.streak}</span>}
              </div>
              <div style={s.cardBody}>{summary.subline}</div>
            </Link>
          );
        })}
      </div>
    </Layout>
  );
}

const s = {
  topRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  h1: { fontFamily: theme.font.heading, fontSize: 24, margin: 0 },
  addBtn: { background: theme.color.dark, color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '9px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  section: { background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, padding: '20px 22px', marginBottom: 18 },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, marginBottom: 4, fontFamily: theme.font.mono },
  h2: { fontFamily: theme.font.heading, fontSize: 18, margin: '0 0 14px', fontWeight: 600 },
  todoRow: { display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${theme.color.border}` },
  todoLabel: { flex: 1, fontSize: 13.5 },
  todoTag: { fontSize: 11.5, fontWeight: 600 },
  followupLink: { display: 'block', textDecoration: 'none', color: theme.color.text },
  followupDot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  empty: { textAlign: 'center', padding: 40, color: theme.color.textMuted, fontFamily: theme.font.mono },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 14 },
  card: { display: 'block', textDecoration: 'none', color: theme.color.text, background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, overflow: 'hidden' },
  cardTop: { padding: '14px 16px', color: '#fff', fontWeight: 700, fontSize: 14.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  streakBadge: { fontSize: 12, fontWeight: 600 },
  cardBody: { padding: '12px 16px', fontSize: 12.5, color: theme.color.textMuted }
};
