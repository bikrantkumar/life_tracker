import { useState } from 'react';
import { theme } from '../lib/theme';

export default function CounterTrack({ track, data, onSave, editable }) {
  const unit = data.unit || '';
  const entries = data.entries || [];
  const [unitInput, setUnitInput] = useState(unit);
  const [value, setValue] = useState('');
  const [note, setNote] = useState('');

  const patch = (next) => onSave({ ...data, ...next });

  const saveUnit = () => { if (unitInput !== unit) patch({ unit: unitInput.trim() }); };

  const addEntry = () => {
    const num = parseFloat(value);
    if (Number.isNaN(num)) return;
    const today = new Date().toISOString().slice(0, 10);
    patch({ entries: [{ id: 'e_' + Date.now(), date: today, value: num, note: note.trim() }, ...entries] });
    setValue(''); setNote('');
  };
  const deleteEntry = (id) => patch({ entries: entries.filter(e => e.id !== id) });

  const total = entries.reduce((sum, e) => sum + e.value, 0);
  const last30 = entries.filter(e => {
    const days = Math.floor((new Date() - new Date(e.date)) / 86400000);
    return days <= 30;
  }).reduce((sum, e) => sum + e.value, 0);

  return (
    <div>
      <div style={{ ...s.hero, background: track.color }}>
        <div style={s.heroTop}>
          <span>{track.emoji} {track.label}</span>
          <span style={s.streak}>{total} {unit} total</span>
        </div>
        <div style={s.heroSub}>{last30} {unit} in the last 30 days · {entries.length} entries</div>
      </div>

      <section style={s.section}>
        <div style={s.eyebrow}>Setup</div>
        <h2 style={s.h2}>Unit</h2>
        {editable ? (
          <div style={s.addrow}>
            <input style={s.input} value={unitInput} onChange={e => setUnitInput(e.target.value)}
              placeholder="e.g. pages, km, ₹" onBlur={saveUnit} onKeyDown={e => e.key === 'Enter' && saveUnit()} />
          </div>
        ) : <div style={s.muted}>Tracking in: {unit || '—'}</div>}
      </section>

      <section style={s.section}>
        <div style={s.eyebrow}>Log</div>
        <h2 style={s.h2}>Add entry</h2>
        {editable && (
          <div style={s.addrow}>
            <input style={{ ...s.input, flex: '0 0 100px' }} type="number" value={value} onChange={e => setValue(e.target.value)} placeholder="Amount" />
            <input style={s.input} value={note} onChange={e => setNote(e.target.value)} placeholder="Note (optional)" onKeyDown={e => e.key === 'Enter' && addEntry()} />
            <button style={{ ...s.btn, background: track.color }} onClick={addEntry}>Add</button>
          </div>
        )}
        {entries.length === 0 && <div style={s.emptyRow}>No entries yet.</div>}
        {entries.slice(0, 15).map(e => (
          <div key={e.id} style={s.entryRow}>
            <span style={s.entryDate}>{e.date}</span>
            <span style={{ ...s.valuePill, background: track.color }}>{e.value} {unit}</span>
            <span style={s.entryNote}>{e.note || '—'}</span>
            {editable && <button style={s.del} onClick={() => deleteEntry(e.id)}>×</button>}
          </div>
        ))}
      </section>
    </div>
  );
}

const s = {
  hero: { borderRadius: theme.radius.lg, padding: '18px 20px', marginBottom: 18, color: '#fff' },
  heroTop: { display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 16 },
  heroSub: { fontSize: 12.5, opacity: 0.9, marginTop: 4 },
  streak: { fontSize: 12.5, fontWeight: 600 },
  section: { background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, padding: '20px 22px', marginBottom: 14 },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, marginBottom: 4, fontFamily: theme.font.mono },
  h2: { fontFamily: theme.font.heading, fontSize: 18, margin: '0 0 14px', fontWeight: 600 },
  addrow: { display: 'flex', gap: 8 },
  input: { flex: 1, padding: '9px 11px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, fontSize: 13.5 },
  btn: { color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '9px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  emptyRow: { fontSize: 12, color: theme.color.textFaint, padding: '10px 0', fontFamily: theme.font.mono },
  muted: { fontSize: 12.5, color: theme.color.textFaint, fontStyle: 'italic' },
  entryRow: { display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${theme.color.border}`, fontSize: 13 },
  entryDate: { fontFamily: theme.font.mono, fontSize: 11.5, color: theme.color.textMuted, width: 78, flexShrink: 0 },
  valuePill: { color: '#fff', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4, flexShrink: 0 },
  entryNote: { flex: 1, color: '#333' },
  del: { background: 'none', border: 'none', color: theme.color.danger, cursor: 'pointer', fontSize: 16 }
};
