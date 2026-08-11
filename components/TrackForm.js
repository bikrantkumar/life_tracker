import { useState } from 'react';
import { ENTRY_TYPES, TRACK_COLORS } from '../lib/entryTypes';
import { theme } from '../lib/theme';

const EMOJI_OPTIONS = ['📌', '🏠', '📚', '🎸', '🏋️', '🛠️', '📈', '🎨', '🍳', '✈️', '💰', '🧘', '📖', '🌱', '🎯'];

export default function TrackForm({ onSubmit, onCancel }) {
  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState(EMOJI_OPTIONS[0]);
  const [color, setColor] = useState(TRACK_COLORS[0]);
  const [entryType, setEntryType] = useState(ENTRY_TYPES[0].id);

  const submit = (e) => {
    e.preventDefault();
    if (!label.trim()) return;
    onSubmit({ label: label.trim(), emoji, color, entry_type: entryType });
  };

  return (
    <form style={s.card} onSubmit={submit}>
      <div style={s.eyebrow}>New track</div>
      <input style={s.input} placeholder="Track name (e.g. 'Reading')" value={label}
        onChange={e => setLabel(e.target.value)} autoFocus />

      <div style={s.row}>
        <span style={s.label}>Icon</span>
        <div style={s.swatchRow}>
          {EMOJI_OPTIONS.map(e => (
            <button type="button" key={e} onClick={() => setEmoji(e)}
              style={{ ...s.emojiBtn, ...(emoji === e ? s.emojiBtnActive : {}) }}>{e}</button>
          ))}
        </div>
      </div>

      <div style={s.row}>
        <span style={s.label}>Color</span>
        <div style={s.swatchRow}>
          {TRACK_COLORS.map(c => (
            <button type="button" key={c} onClick={() => setColor(c)}
              style={{ ...s.colorBtn, background: c, ...(color === c ? s.colorBtnActive : {}) }} />
          ))}
        </div>
      </div>

      <div style={s.row}>
        <span style={s.label}>Type</span>
        <div style={s.typeList}>
          {ENTRY_TYPES.map(t => (
            <label key={t.id} style={{ ...s.typeOption, ...(entryType === t.id ? s.typeOptionActive : {}) }}>
              <input type="radio" name="entryType" checked={entryType === t.id} onChange={() => setEntryType(t.id)} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{t.label}</div>
                <div style={{ fontSize: 11.5, color: theme.color.textMuted }}>{t.desc}</div>
              </div>
            </label>
          ))}
        </div>
      </div>

      <div style={s.actions}>
        <button type="button" style={s.cancelBtn} onClick={onCancel}>Cancel</button>
        <button type="submit" style={{ ...s.btn, background: color }}>Create track</button>
      </div>
    </form>
  );
}

const s = {
  card: { background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, padding: '20px 22px', marginBottom: 18, display: 'flex', flexDirection: 'column', gap: 14 },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, fontFamily: theme.font.mono },
  input: { padding: '11px 13px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, fontSize: 14 },
  row: { display: 'flex', flexDirection: 'column', gap: 8 },
  label: { fontSize: 11.5, fontWeight: 600, color: theme.color.textMuted },
  swatchRow: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  emojiBtn: { width: 34, height: 34, borderRadius: theme.radius.sm, border: `1px solid ${theme.color.border}`, background: '#fff', fontSize: 16, cursor: 'pointer' },
  emojiBtnActive: { borderColor: theme.color.text, background: theme.color.borderSoft },
  colorBtn: { width: 26, height: 26, borderRadius: theme.radius.pill, border: '2px solid transparent', cursor: 'pointer' },
  colorBtnActive: { borderColor: theme.color.text },
  typeList: { display: 'flex', flexDirection: 'column', gap: 6 },
  typeOption: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, cursor: 'pointer' },
  typeOptionActive: { borderColor: theme.color.text, background: theme.color.borderSoft },
  actions: { display: 'flex', gap: 8, justifyContent: 'flex-end', marginTop: 4 },
  cancelBtn: { background: 'none', border: 'none', color: theme.color.textMuted, cursor: 'pointer', fontSize: 13, padding: '10px 12px' },
  btn: { color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '10px 18px', fontWeight: 600, fontSize: 13.5, cursor: 'pointer' }
};
