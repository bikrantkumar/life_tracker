import { useState } from 'react';

const STATUS_ORDER = ['applied', 'screening', 'interview', 'offer', 'rejected'];
const STATUS_LABEL = { applied: 'Applied', screening: 'Screening', interview: 'Interview', offer: 'Offer', rejected: 'Rejected' };

const WEEKS = [
  { id: 'w1', title: 'Week 1 · Foundation', dates: 'Jul 14-20', tasks: [
    'Consolidate the 3 CV versions into one clean base resume',
    'Set up job alerts on LinkedIn, Naukri, Wellfound for target roles',
    'List 8-10 target companies (logistics, payments, growth)',
    'Message 5 IIM-A / Myntra-Flipkart contacts for referrals',
    'Draft your one-line pitch / summary for outreach messages'
  ]},
  { id: 'w2', title: 'Week 2 · Apply + Network', dates: 'Jul 21-27', tasks: [
    'Apply to 5-8 roles, tailoring resume keywords per JD',
    'Send 5 more referral / warm outreach messages',
    'Write out 2 STAR stories (Value Shipping, Polygon Serviceability)',
    'Do 1 mock product-sense question end to end'
  ]},
  { id: 'w3', title: 'Week 3 · Apply + Network', dates: 'Jul 28 - Aug 3', tasks: [
    'Apply to 5-8 more roles',
    'Follow up on Week 1-2 applications with no response',
    'Write 2 more STAR stories from your Oracle + growth bullets',
    'Practice 1 guesstimate / metrics case'
  ]},
  { id: 'w4', title: 'Week 4 · First-round momentum', dates: 'Aug 4-10', tasks: [
    'Audit response rate -- if low, revisit CV targeting/level',
    "Keep applying at the same pace (don't stop for early interviews)",
    'Prep company-specific notes for any screens booked',
    'Refresh LinkedIn headline + About section'
  ]},
  { id: 'w5', title: 'Week 5 · Interview depth', dates: 'Aug 11-17', tasks: [
    'Shift focus to interview prep over new applications',
    'Run 2 mock product design / sense rounds',
    'Prepare thoughtful questions for each interviewer',
    'Line up 2-3 references'
  ]},
  { id: 'w6', title: 'Week 6 · Interview depth + Close', dates: 'Aug 18-24', tasks: [
    'Continue interview loops, track feedback themes',
    'Prep negotiation range using market data',
    'Keep 1-2 backup applications warm in case timelines slip'
  ]},
  { id: 'w7', title: 'Week 7 · Decision & Close', dates: 'Aug 25-31', tasks: [
    'Compare offers on comp, scope, team, growth',
    'Negotiate -- use competing offers as leverage if you have them',
    'Sign, notify other pipelines, plan notice period'
  ]}
];

const RESOURCES = [
  { tag: 'Podcast', name: "Lenny's Podcast", desc: 'Tactical PM interviews -- great for interview prep.', link: 'https://www.lennysnewsletter.com/podcast' },
  { tag: 'Podcast', name: 'Masters of Scale', desc: 'Founder/operator stories for growth framing.', link: 'https://mastersofscale.com/' },
  { tag: 'Newsletter', name: "Lenny's Newsletter", desc: 'Weekly tactical essays on PM and offer negotiation.', link: 'https://www.lennysnewsletter.com/' },
  { tag: 'Newsletter', name: 'Reforge Blog', desc: 'Growth frameworks for supply chain/growth PM cases.', link: 'https://www.reforge.com/blog' },
  { tag: 'Course', name: 'Exponent PM Interview Prep', desc: 'Structured mock interview practice.', link: 'https://www.tryexponent.com/' },
  { tag: 'Community', name: 'r/ProductManagement', desc: 'Peer discussion on offers and comp bands.', link: 'https://www.reddit.com/r/ProductManagement/' },
  { tag: 'Comp data', name: 'Levels.fyi', desc: 'Check comp bands before you negotiate.', link: 'https://www.levels.fyi/' },
  { tag: 'Practice', name: 'Product Alliance', desc: 'Guesstimate and metrics case practice.', link: 'https://www.productalliance.com/' }
];

function currentWeekIndex() {
  const start = new Date('2026-07-14');
  const diff = Math.floor((new Date() - start) / 86400000);
  return Math.max(0, Math.min(WEEKS.length - 1, Math.floor(diff / 7)));
}

export default function JobsTrack({ data, onSave, editable }) {
  const tasks = data.tasks || {};
  const apps = data.apps || [];
  const resDone = data.resDone || {};
  const [subtab, setSubtab] = useState('today');
  const [expandedWeek, setExpandedWeek] = useState(null);
  const [form, setForm] = useState({ company: '', role: '', date: new Date().toISOString().slice(0, 10), status: 'applied' });
  const [customTask, setCustomTask] = useState('');

  const patch = (next) => onSave({ ...data, ...next });

  const toggleTask = (key) => patch({ tasks: { ...tasks, [key]: !tasks[key] } });
  const addCustomTask = (weekId) => {
    if (!customTask.trim()) return;
    WEEKS.find(w => w.id === weekId).tasks.push(customTask.trim());
    setCustomTask('');
    setSubtab(subtab);
  };
  const addApp = () => {
    if (!form.company || !form.role) return;
    patch({ apps: [...apps, { id: 'app_' + Date.now(), ...form, notes: '' }] });
    setForm({ ...form, company: '', role: '' });
  };
  const updateStatus = (id, status) => patch({ apps: apps.map(a => a.id === id ? { ...a, status } : a) });
  const deleteApp = (id) => patch({ apps: apps.filter(a => a.id !== id) });
  const toggleRes = (i) => patch({ resDone: { ...resDone, [i]: !resDone[i] } });

  const week = WEEKS[currentWeekIndex()];
  const boardApps = apps.filter(a => a.status !== 'rejected').slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 6);

  return (
    <div>
      <div style={s.board}>
        <div style={s.boardTop}>
          <span>Board</span>
          <span>{new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
        </div>
        <div style={{ ...s.boardRow, ...s.boardRowHead }}>
          <span>Company / Role</span><span>Status</span><span>Applied</span><span>Notes</span>
        </div>
        {boardApps.length === 0 && <div style={s.emptyRow}>No applications logged yet.</div>}
        {boardApps.map(a => (
          <div style={s.boardRow} key={a.id}>
            <span>{a.company} — {a.role}</span>
            <span><span style={{ ...s.pill, ...statusColor(a.status) }}>{STATUS_LABEL[a.status]}</span></span>
            <span>{a.date}</span>
            <span style={{ color: '#8890A0' }}>{a.notes || '—'}</span>
          </div>
        ))}
      </div>

      <div style={s.tabs}>
        {['today', 'plan', 'apps', 'resources'].map(t => (
          <button key={t} onClick={() => setSubtab(t)} style={{ ...s.tabBtn, ...(subtab === t ? s.tabBtnActive : {}) }}>
            {t === 'today' ? 'Today' : t === 'plan' ? '7-Week Plan' : t === 'apps' ? 'Applications' : 'Resources'}
          </button>
        ))}
      </div>

      {subtab === 'today' && (
        <section style={s.section}>
          <div style={s.eyebrow}>{week.dates}</div>
          <h2 style={s.h2}>{week.title}</h2>
          {week.tasks.map((t, i) => <TaskRow key={i} weekId={week.id} idx={i} text={t} tasks={tasks} onToggle={toggleTask} editable={editable} />)}
          {editable && (
            <div style={s.addrow}>
              <input style={s.input} value={customTask} onChange={e => setCustomTask(e.target.value)} placeholder="Add a custom task for this week…" />
              <button style={s.btn} onClick={() => addCustomTask(week.id)}>Add</button>
            </div>
          )}
        </section>
      )}

      {subtab === 'plan' && (
        <section style={s.section}>
          <div style={s.eyebrow}>Jul 14 - Aug 31</div>
          <h2 style={s.h2}>Full plan</h2>
          {WEEKS.map(w => (
            <WeekAccordion key={w.id} week={w} tasks={tasks} onToggle={toggleTask} editable={editable}
              expanded={expandedWeek === w.id} onExpand={() => setExpandedWeek(expandedWeek === w.id ? null : w.id)} />
          ))}
        </section>
      )}

      {subtab === 'apps' && (
        <section style={s.section}>
          <div style={s.eyebrow}>Tracker</div>
          <h2 style={s.h2}>Applications</h2>
          {editable && (
            <div style={s.appForm}>
              <input style={s.input} placeholder="Company" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
              <input style={s.input} placeholder="Role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} />
              <input style={s.input} type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} />
              <select style={s.input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                {STATUS_ORDER.map(st => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
              </select>
              <button style={s.btn} onClick={addApp}>Add</button>
            </div>
          )}
          {apps.length === 0 && <div style={s.emptyRow}>No applications logged yet.</div>}
          {apps.length > 0 && (
            <table style={s.table}>
              <thead><tr><th>Company</th><th>Role</th><th>Applied</th><th>Status</th><th></th></tr></thead>
              <tbody>
                {apps.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).map(a => (
                  <tr key={a.id}>
                    <td>{a.company}</td><td>{a.role}</td><td>{a.date}</td>
                    <td>
                      {editable ? (
                        <select value={a.status} onChange={e => updateStatus(a.id, e.target.value)}>
                          {STATUS_ORDER.map(st => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
                        </select>
                      ) : <span style={{ ...s.pill, ...statusColor(a.status) }}>{STATUS_LABEL[a.status]}</span>}
                    </td>
                    <td>{editable && <button style={s.del} onClick={() => deleteApp(a.id)}>×</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {subtab === 'resources' && (
        <section style={s.section}>
          <div style={s.eyebrow}>Curated</div>
          <h2 style={s.h2}>Learning resources</h2>
          <div style={s.resGrid}>
            {RESOURCES.map((r, i) => (
              <div style={s.resCard} key={i}>
                <input type="checkbox" checked={!!resDone[i]} disabled={!editable} onChange={() => toggleRes(i)} />
                <div>
                  <div style={s.resTag}>{r.tag}</div>
                  <div style={{ fontWeight: 600 }}><a href={r.link} target="_blank" rel="noopener noreferrer">{r.name}</a></div>
                  <div style={{ fontSize: 12, color: '#6B7280' }}>{r.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function TaskRow({ weekId, idx, text, tasks, onToggle, editable }) {
  const key = `${weekId}:${idx}`;
  const done = !!tasks[key];
  return (
    <div style={{ ...s.task, ...(done ? { opacity: 0.55 } : {}) }}>
      <input type="checkbox" checked={done} disabled={!editable} onChange={() => onToggle(key)} />
      <label style={done ? { textDecoration: 'line-through' } : {}}>{text}</label>
    </div>
  );
}

function WeekAccordion({ week, tasks, onToggle, expanded, onExpand, editable }) {
  const doneCount = week.tasks.filter((_, i) => tasks[`${week.id}:${i}`]).length;
  return (
    <div style={s.week}>
      <div style={s.weekHead} onClick={onExpand}>
        <div><span style={{ fontWeight: 600 }}>{week.title}</span><div style={{ fontSize: 11, color: '#6B7280' }}>{week.dates}</div></div>
        <span style={{ color: '#3D8361' }}>{doneCount}/{week.tasks.length}</span>
      </div>
      {expanded && <div style={{ padding: '4px 4px 12px' }}>
        {week.tasks.map((t, i) => <TaskRow key={i} weekId={week.id} idx={i} text={t} tasks={tasks} onToggle={onToggle} editable={editable} />)}
      </div>}
    </div>
  );
}

function statusColor(status) {
  const map = {
    applied: { background: '#2E3A55', color: '#9DB4F0' },
    screening: { background: '#4A3A1C', color: '#E8A33D' },
    interview: { background: '#3A2E52', color: '#C6A8F0' },
    offer: { background: '#1E4231', color: '#6FD1A0' },
    rejected: { background: '#402626', color: '#E39494' }
  };
  return map[status] || {};
}

const s = {
  board: { background: '#161B29', color: '#F4F3EE', borderRadius: 10, padding: '18px 20px', marginBottom: 18 },
  boardTop: { display: 'flex', justifyContent: 'space-between', fontSize: 11, letterSpacing: '.1em', color: '#9AA0AE', textTransform: 'uppercase', fontFamily: 'monospace', marginBottom: 8 },
  boardRow: { display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', gap: 10, fontSize: 12.5, padding: '9px 0', borderTop: '1px solid rgba(255,255,255,0.1)', fontFamily: 'monospace', alignItems: 'center' },
  boardRowHead: { color: '#9AA0AE', fontSize: 10.5, textTransform: 'uppercase', borderTop: 'none' },
  emptyRow: { fontSize: 12, color: '#7A8093', padding: '14px 0', fontFamily: 'monospace' },
  pill: { padding: '2px 8px', borderRadius: 3, fontWeight: 600, fontSize: 11 },
  tabs: { display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' },
  tabBtn: { fontWeight: 600, fontSize: 13, padding: '7px 14px', borderRadius: 7, border: '1px solid #E4E2DA', background: '#fff', color: '#6B7280', cursor: 'pointer' },
  tabBtnActive: { background: '#161B29', color: '#fff', borderColor: '#161B29' },
  section: { background: '#fff', border: '1px solid #E4E2DA', borderRadius: 10, padding: '20px 22px', marginBottom: 14 },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: '#6B7280', marginBottom: 4, fontFamily: 'monospace' },
  h2: { fontSize: 18, margin: '0 0 14px', fontWeight: 600 },
  task: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '9px 0', borderBottom: '1px solid #E4E2DA' },
  addrow: { display: 'flex', gap: 8, marginTop: 12 },
  input: { flex: 1, padding: '9px 11px', border: '1px solid #E4E2DA', borderRadius: 6, fontSize: 13.5 },
  btn: { background: '#161B29', color: '#fff', border: 'none', borderRadius: 6, padding: '9px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  week: { border: '1px solid #E4E2DA', borderRadius: 8, marginBottom: 8 },
  weekHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', cursor: 'pointer', background: '#FCFBF8' },
  appForm: { display: 'grid', gridTemplateColumns: '1.3fr 1.3fr 1fr 1fr auto', gap: 8, marginBottom: 16 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13.5 },
  del: { background: 'none', border: 'none', color: '#D65F5F', cursor: 'pointer', fontSize: 16 },
  resGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  resCard: { border: '1px solid #E4E2DA', borderRadius: 8, padding: '12px 14px', display: 'flex', gap: 10 },
  resTag: { fontSize: 9.5, letterSpacing: '.06em', textTransform: 'uppercase', color: '#3B5BA9', background: '#EEF1FA', padding: '1px 6px', borderRadius: 3, display: 'inline-block', marginBottom: 5, fontFamily: 'monospace' }
};
