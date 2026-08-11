import { useState } from 'react';
import { theme } from '../lib/theme';

function todayIso() { return new Date().toISOString().slice(0, 10); }

export default function ChecklistTrack({ track, data, onSave, editable }) {
  const items = data.items || [];
  const log = data.log || {};
  const [newItem, setNewItem] = useState('');
  const today = todayIso();
  const todayLog = log[today] || {};

  const patch = (next) => onSave({ ...data, ...next });

  const addItem = () => {
    if (!newItem.trim()) return;
    patch({ items: [...items, { id: 'i_' + Date.now(), label: newItem.trim() }] });
    setNewItem('');
  };
  const deleteItem = (id) => {
    const nextLog = {};
    Object.keys(log).forEach(date => {
      const { [id]: _drop, ...rest } = log[date];
      nextLog[date] = rest;
    });
    patch({ items: items.filter(i => i.id !== id), log: nextLog });
  };
  const toggleToday = (id) => {
    patch({ log: { ...log, [today]: { ...todayLog, [id]: !todayLog[id] } } });
  };

  const doneToday = items.filter(i => todayLog[i.id]).length;
  const streak = computeChecklistStreak(items, log);

  return (
    <div>
      <div style={{ ...s.hero, background: track.color }}>
        <div style={s.heroTop}>
          <span>{track.emoji} {track.label}</span>
          <span style={s.streak}>{streak > 0 ? `🔥 ${streak} day streak` : 'No streak yet'}</span>
        </div>
        <div style={s.heroSub}>{items.length ? `${doneToday}/${items.length} done today` : 'No items yet'}</div>
      </div>

      <section style={s.section}>
        <div style={s.eyebrow}>Today</div>
        <h2 style={s.h2}>Checklist</h2>
        {items.length === 0 && <div style={s.emptyRow}>No items yet — add one below.</div>}
        {items.map(item => (
          <div key={item.id} style={s.itemRow}>
            <input type="checkbox" checked={!!todayLog[item.id]} disabled={!editable} onChange={() => toggleToday(item.id)} style={{ accentColor: track.color }} />
            <label style={{ flex: 1, ...(todayLog[item.id] ? { textDecoration: 'line-through', color: theme.color.textFaint } : {}) }}>{item.label}</label>
            {editable && <button style={s.del} onClick={() => deleteItem(item.id)}>×</button>}
          </div>
        ))}
        {editable && (
          <div style={s.addrow}>
            <input style={s.input} value={newItem} onChange={e => setNewItem(e.target.value)}
              placeholder="Add a checklist item…" onKeyDown={e => e.key === 'Enter' && addItem()} />
            <button style={{ ...s.btn, background: track.color }} onClick={addItem}>Add</button>
          </div>
        )}
      </section>
    </div>
  );
}

function computeChecklistStreak(items, log) {
  if (!items.length) return 0;
  let streak = 0;
  let cursor = new Date();
  while (true) {
    const iso = cursor.toISOString().slice(0, 10);
    const dayLog = log[iso];
    const allDone = dayLog && items.every(i => dayLog[i.id]);
    if (allDone) { streak++; cursor.setDate(cursor.getDate() - 1); }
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
  itemRow: { display: 'flex', gap: 10, alignItems: 'center', padding: '9px 0', borderBottom: `1px solid ${theme.color.border}` },
  addrow: { display: 'flex', gap: 8, marginTop: 12 },
  input: { flex: 1, padding: '9px 11px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, fontSize: 13.5 },
  btn: { color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '9px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  emptyRow: { fontSize: 12, color: theme.color.textFaint, padding: '10px 0', fontFamily: theme.font.mono },
  del: { background: 'none', border: 'none', color: theme.color.danger, cursor: 'pointer', fontSize: 16 }
};
