import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { supabase } from '../../lib/supabaseClient';
import { apiFetch } from '../../lib/apiClient';
import Layout from '../../components/Layout';
import JobsTrack from '../../components/JobsTrack';
import GenericTrack from '../../components/GenericTrack';
import ChecklistTrack from '../../components/ChecklistTrack';
import CounterTrack from '../../components/CounterTrack';
import { theme } from '../../lib/theme';

export default function TrackPage() {
  const router = useRouter();
  const { id } = router.query;
  const [user, setUser] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [track, setTrack] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user || null));
  }, []);

  useEffect(() => {
    if (!id) return;
    apiFetch('/api/tracks').then(d => setTracks(d.tracks));
    apiFetch(`/api/tracks/${id}`).then(d => { setTrack(d.track); setLoaded(true); })
      .catch(() => setLoaded(true));
  }, [id]);

  const save = async (nextData) => {
    setTrack(t => ({ ...t, data: nextData }));
    const { track: updated } = await apiFetch(`/api/tracks/${id}`, { method: 'PATCH', body: { data: nextData } });
    setTrack(updated);
  };

  const deleteTrack = async () => {
    if (!confirm(`Delete "${track.label}"? This can't be undone.`)) return;
    await apiFetch(`/api/tracks/${id}`, { method: 'DELETE' });
    router.replace('/');
  };

  if (!user || !loaded) return null;

  if (!track) {
    return (
      <Layout user={user} tracks={tracks}>
        <div style={s.empty}>Track not found.</div>
      </Layout>
    );
  }

  const props = { track, data: track.data || {}, onSave: save, editable: true };

  return (
    <Layout user={user} tracks={tracks}>
      <div style={s.actions}>
        <button style={s.delBtn} onClick={deleteTrack}>Delete track</button>
      </div>
      {track.entry_type === 'jobs' && <JobsTrack {...props} />}
      {track.entry_type === 'checkins' && <GenericTrack {...props} />}
      {track.entry_type === 'checklist' && <ChecklistTrack {...props} />}
      {track.entry_type === 'counter' && <CounterTrack {...props} />}
    </Layout>
  );
}

const s = {
  actions: { display: 'flex', justifyContent: 'flex-end', marginBottom: 10 },
  delBtn: { background: 'none', border: 'none', color: theme.color.textFaint, fontSize: 12, cursor: 'pointer' },
  empty: { textAlign: 'center', padding: 60, color: theme.color.textMuted, fontFamily: theme.font.mono }
};
