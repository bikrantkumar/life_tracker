import { useState } from 'react';
import { theme } from '../lib/theme';

export default function GenericTrack({ track, data, onSave, editable }) {
  const goals = data.goals || [];
  const checkins = data.checkins || [];
  const [goalText, setGoalText] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [checkinNote, setCheckinNote] = useState('');
  const [checkinRating, setCheckinRating] = useState(3);

  const patch = (next) => onSave({ ...data, ...next });

  const addGoal = () => {
    if (!goalText.trim()) return;
    patch({ goals: [...goals, { id: 'g_' + Date.now(), text: goalText.trim(), target: goalTarget, done: false }] });
    setGoalText(''); setGoalTarget('');
  };
  const toggleGoal = (id) => patch({ goals: goals.map(g => g.id === id ? { ...g, done: !g.done } : g) });
  const deleteGoal = (id) => patch({ goals: goals.filter(g => g.id !== id) });

  const addCheckin = () => {
    const today = new Date().toISOString().slice(0, 10);
    const next = [{ id: 'c_' + Date.now(), date: today, note: checkinNote.trim(), rating: checkinRating }, ...checkins];
    patch({ checkins: next });
    setCheckinNote('');
  };
  const deleteCheckin = (id) => patch({ checkins: checkins.filter(c => c.id !== id) });

  const streak = computeStreak(checkins);
  const activeGoals = goals.filter(g => !g.done);
  const doneGoals = goals.filter(g => g.done);
  const checkedInToday = checkins.some(c => c.date === new Date().toISOString().slice(0, 10));

  return (
    <div>
      <div style={{ ...s.hero, background: track.color }}>
        <div style={s.heroTop}>
          <span>{track.emoji} {track.label}</span>
          <span style={s.streak}>{streak > 0 ? `🔥 ${streak} day streak` : 'No streak yet'}</span>
        </div>
        <div style={s.heroSub}>{activeGoals.length} active goal{activeGoals.length !== 1 ? 's' : ''} · {checkins.length} check-in{checkins.length !== 1 ? 's' : ''} logged</div>
      </div>

      <section style={s.section}>
        <div style={s.eyebrow}>Today</div>
        <h2 style={s.h2}>Check in</h2>
        {editable ? (
          <>
            <div style={s.ratingRow}>
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} onClick={() => setCheckinRating(n)}
                  style={{ ...s.ratingBtn, ...(checkinRating === n ? { background: track.color, color: '#fff', borderColor: track.color } : {}) }}>
                  {n}
                </button>
              ))}
              <span style={s.ratingLabel}>how did today go? (1 = rough, 5 = great)</span>
            </div>
            <div style={s.addrow}>
              <input style={s.input} value={checkinNote} onChange={e => setCheckinNote(e.target.value)}
                placeholder="What did you do today?" onKeyDown={e => e.key === 'Enter' && addCheckin()} />
              <button style={{ ...s.btn, background: track.color }} onClick={addCheckin}>
                {checkedInToday ? 'Add another' : "Check in"}
              </button>
            </div>
          </>
        ) : <div style={s.muted}>View-only.</div>}

        {checkins.length === 0 && <div style={s.emptyRow}>No check-ins yet.</div>}
        {checkins.slice(0, 10).map(c => (
          <div key={c.id} style={s.checkinRow}>
            <span style={s.checkinDate}>{c.date}</span>
            <span style={{ ...s.ratingPill, background: track.color }}>{c.rating}/5</span>
            <span style={s.checkinNote}>{c.note || '—'}</span>
            {editable && <button style={s.del} onClick={() => deleteCheckin(c.id)}>×</button>}
          </div>
        ))}
      </section>

      <section style={s.section}>
        <div style={s.eyebrow}>Targets</div>
        <h2 style={s.h2}>Goals</h2>
        {editable && (
          <div style={s.appForm}>
            <input style={s.input} placeholder="Goal (e.g. 'Repaint living room')" value={goalText} onChange={e => setGoalText(e.target.value)} />
            <input style={{ ...s.input, flex: '0 0 160px' }} type="date" value={goalTarget} onChange={e => setGoalTarget(e.target.value)} />
            <button style={{ ...s.btn, background: track.color }} onClick={addGoal}>Add goal</button>
          </div>
        )}
        {goals.length === 0 && <div style={s.emptyRow}>No goals set yet.</div>}
        {activeGoals.map(g => <GoalRow key={g.id} g={g} onToggle={toggleGoal} onDelete={deleteGoal} editable={editable} color={track.color} />)}
        {doneGoals.length > 0 && (
          <>
            <div style={{ ...s.eyebrow, marginTop: 16 }}>Completed</div>
            {doneGoals.map(g => <GoalRow key={g.id} g={g} onToggle={toggleGoal} onDelete={deleteGoal} editable={editable} color={track.color} />)}
          </>
        )}
      </section>
    </div>
  );
}

function GoalRow({ g, onToggle, onDelete, editable, color }) {
  return (
    <div style={s.goalRow}>
      <input type="checkbox" checked={g.done} disabled={!editable} onChange={() => onToggle(g.id)} style={{ accentColor: color }} />
      <label style={{ flex: 1, ...(g.done ? { textDecoration: 'line-through', color: '#9AA0AE' } : {}) }}>{g.text}</label>
      {g.target && <span style={s.goalTarget}>{g.target}</span>}
      {editable && <button style={s.del} onClick={() => onDelete(g.id)}>×</button>}
    </div>
  );
}

function computeStreak(checkins) {
  if (!checkins.length) return 0;
  const dates = new Set(checkins.map(c => c.date));
  let streak = 0;
  let cursor = new Date();
  while (true) {
    const iso = cursor.toISOString().slice(0, 10);
    if (dates.has(iso)) { streak++; cursor.setDate(cursor.getDate() - 1); }
    else break;
  }
  return streak;
}

const s = {
  hero: { borderRadius: theme.radius.lg, padding: '18px 20px', marginBottom: 18, color: '#fff' },
  heroTop: { display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16 },
  heroSub: { fontSize: 12.5, opacity: 0.9, marginTop: 4 },
  streak: { fontSize: 12.5, fontWeight: 600 },
  section: { background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, padding: '20px 22px', marginBottom: 14 },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, marginBottom: 4, fontFamily: theme.font.mono },
  h2: { fontFamily: theme.font.heading, fontSize: 18, margin: '0 0 14px', fontWeight: 600 },
  addrow: { display: 'flex', gap: 8, marginTop: 4, marginBottom: 14 },
  input: { flex: 1, padding: '9px 11px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, fontSize: 13.5 },
  btn: { color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '9px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  emptyRow: { fontSize: 12, color: theme.color.textFaint, padding: '10px 0', fontFamily: theme.font.mono },
  muted: { fontSize: 12.5, color: theme.color.textFaint, fontStyle: 'italic', marginBottom: 10 },
  ratingRow: { display: 'flex', gap: 6, alignItems: 'center', marginBottom: 10, flexWrap: 'wrap' },
  ratingBtn: { width: 30, height: 30, borderRadius: theme.radius.sm, border: `1px solid ${theme.color.border}`, background: '#fff', cursor: 'pointer', fontWeight: 600, fontSize: 13 },
  ratingLabel: { fontSize: 11.5, color: theme.color.textFaint, marginLeft: 6 },
  checkinRow: { display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${theme.color.border}`, fontSize: 13 },
  checkinDate: { fontFamily: theme.font.mono, fontSize: 11.5, color: theme.color.textMuted, width: 78, flexShrink: 0 },
  ratingPill: { color: '#fff', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4, flexShrink: 0 },
  checkinNote: { flex: 1, color: '#333' },
  appForm: { display: 'flex', gap: 8, marginBottom: 16 },
  goalRow: { display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${theme.color.border}` },
  goalTarget: { fontFamily: theme.font.mono, fontSize: 11, color: theme.color.textFaint },
  del: { background: 'none', border: 'none', color: theme.color.danger, cursor: 'pointer', fontSize: 16 }
};
