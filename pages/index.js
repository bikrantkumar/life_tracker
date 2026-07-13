import { useEffect, useState } from 'react';
import { TRACKS, trackById } from '../lib/tracksConfig';
import JobsTrack from '../components/JobsTrack';
import GenericTrack from '../components/GenericTrack';

export default function Home() {
  const [jobs, setJobs] = useState({});
  const [tracks, setTracks] = useState({});
  const [loaded, setLoaded] = useState(false);
  const [activeTrack, setActiveTrack] = useState('jobs');
  const [editToken, setEditToken] = useState('');
  const [editable, setEditable] = useState(false);
  const [showUnlock, setShowUnlock] = useState(false);
  const [unlockInput, setUnlockInput] = useState('');
  const [unlockError, setUnlockError] = useState('');

  useEffect(() => {
    fetch('/api/data').then(r => r.json()).then(d => {
      setJobs(d.jobs || {});
      setTracks(d.tracks || {});
      setLoaded(true);
    });
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem('editToken') : null;
    if (saved) { setEditToken(saved); setEditable(true); }
  }, []);

  const saveJobs = (next) => {
    setJobs(next);
    fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-edit-token': editToken },
      body: JSON.stringify({ jobs: next })
    }).then(r => { if (r.status === 401) setEditable(false); });
  };

  const saveTrack = (trackId, next) => {
    const nextTracks = { ...tracks, [trackId]: next };
    setTracks(nextTracks);
    fetch('/api/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-edit-token': editToken },
      body: JSON.stringify({ tracks: nextTracks })
    }).then(r => { if (r.status === 401) setEditable(false); });
  };

  const tryUnlock = () => {
    // Real enforcement happens server-side on every save (401 if wrong) --
    // this just avoids showing edit controls until we know the token is right.
    fetch('/api/data', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-edit-token': unlockInput }, body: JSON.stringify({}) })
      .then(r => {
        if (r.status === 401) { setUnlockError('Wrong password'); return; }
        setEditToken(unlockInput);
        setEditable(true);
        sessionStorage.setItem('editToken', unlockInput);
        setShowUnlock(false);
        setUnlockInput('');
        setUnlockError('');
      });
  };

  const lock = () => {
    setEditable(false);
    setEditToken('');
    sessionStorage.removeItem('editToken');
  };

  if (!loaded) return <div style={s.loading}>Loading Bikrant Life Tracker…</div>;

  const track = trackById(activeTrack);

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <div>
          <div style={s.eyebrow}>Bikrant Life Tracker</div>
          <div style={s.headerSub}>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</div>
        </div>
        {editable
          ? <button style={s.lockBtn} onClick={lock}>🔓 Editing — Lock</button>
          : <button style={s.lockBtn} onClick={() => setShowUnlock(true)}>🔒 View only — Unlock</button>}
      </div>

      {showUnlock && (
        <div style={s.unlockBox}>
          <input style={s.input} type="password" placeholder="Edit password" value={unlockInput}
            onChange={e => setUnlockInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && tryUnlock()} />
          <button style={s.btn} onClick={tryUnlock}>Unlock</button>
          <button style={s.cancelBtn} onClick={() => { setShowUnlock(false); setUnlockError(''); }}>Cancel</button>
          {unlockError && <span style={{ color: '#D65F5F', fontSize: 12, marginLeft: 8 }}>{unlockError}</span>}
        </div>
      )}

      <div style={s.nav}>
        {TRACKS.map(t => (
          <button key={t.id} onClick={() => setActiveTrack(t.id)}
            style={{ ...s.navBtn, ...(activeTrack === t.id ? { background: t.color, color: '#fff', borderColor: t.color } : {}) }}>
            {t.emoji} {t.label}
          </button>
        ))}
      </div>

      {track.kind === 'custom'
        ? <JobsTrack data={jobs} onSave={saveJobs} editable={editable} />
        : <GenericTrack track={track} data={tracks[track.id] || {}} onSave={(next) => saveTrack(track.id, next)} editable={editable} />}

      <div style={s.footer}>
        {editable
          ? 'You are in edit mode. Share this link\'s URL for a view-only version -- others won\'t see the unlock unless you give them the password.'
          : 'View-only mode. Ask Bikrant for the edit password to log updates.'}
      </div>
    </div>
  );
}

const s = {
  wrap: { maxWidth: 920, margin: '0 auto', padding: '28px 20px 60px', fontFamily: 'sans-serif', color: '#161B29' },
  loading: { textAlign: 'center', padding: 60, color: '#6B7280', fontFamily: 'monospace' },
  header: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  eyebrow: { fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: '#6B7280', fontFamily: 'monospace' },
  headerSub: { fontSize: 20, fontWeight: 700, marginTop: 2 },
  lockBtn: { border: '1px solid #E4E2DA', background: '#fff', borderRadius: 7, padding: '8px 14px', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' },
  unlockBox: { display: 'flex', gap: 8, alignItems: 'center', marginBottom: 16, background: '#FCFBF8', border: '1px solid #E4E2DA', borderRadius: 8, padding: 12 },
  input: { padding: '9px 11px', border: '1px solid #E4E2DA', borderRadius: 6, fontSize: 13.5 },
  btn: { background: '#161B29', color: '#fff', border: 'none', borderRadius: 6, padding: '9px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  cancelBtn: { background: 'none', border: 'none', color: '#6B7280', cursor: 'pointer', fontSize: 13 },
  nav: { display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' },
  navBtn: { fontWeight: 600, fontSize: 13, padding: '9px 14px', borderRadius: 8, border: '1px solid #E4E2DA', background: '#fff', color: '#6B7280', cursor: 'pointer' },
  footer: { textAlign: 'center', fontSize: 11.5, color: '#9AA0AE', marginTop: 20, fontFamily: 'monospace' }
};
