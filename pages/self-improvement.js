import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '../lib/supabaseClient';
import { apiFetch } from '../lib/apiClient';
import Layout from '../components/Layout';
import TrackForm from '../components/TrackForm';
import { groupTracks } from '../lib/trackGroups';
import { summarizeTrack } from '../lib/stats';
import { theme } from '../lib/theme';

export default function SelfImprovement() {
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

  if (!user || !loaded) return null;

  const { selfImprovement } = groupTracks(tracks);

  return (
    <Layout user={user} tracks={tracks}>
      <div style={s.topRow}>
        <div>
          <div style={s.eyebrow}>Everything else</div>
          <h1 style={s.h1}>Self Improvement</h1>
        </div>
        <button className="btn-hover" style={s.addBtn} onClick={() => setShowForm(v => !v)}>{showForm ? 'Cancel' : '+ Add track'}</button>
      </div>

      {showForm && <TrackForm onSubmit={createTrack} onCancel={() => setShowForm(false)} />}

      {selfImprovement.length === 0 && !showForm && (
        <div style={s.empty}>No tracks here yet — add one above.</div>
      )}

      <div style={s.grid}>
        {selfImprovement.map(track => {
          const summary = summarizeTrack(track);
          return (
            <Link key={track.id} href={`/track/${track.id}`} className="card-hover" style={s.card}>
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
  topRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, marginBottom: 4, fontFamily: theme.font.mono },
  h1: { fontFamily: theme.font.heading, fontSize: 26, margin: 0 },
  addBtn: { background: theme.color.dark, color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '10px 18px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  empty: { textAlign: 'center', padding: 40, color: theme.color.textMuted, fontFamily: theme.font.mono },
  grid: { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16 },
  card: { display: 'block', textDecoration: 'none', color: theme.color.text, background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, overflow: 'hidden' },
  cardTop: { padding: '16px 18px', color: '#fff', fontWeight: 700, fontSize: 14.5, display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  streakBadge: { fontSize: 12, fontWeight: 600 },
  cardBody: { padding: '13px 18px', fontSize: 12.5, color: theme.color.textMuted }
};
