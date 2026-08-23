import { useState, Fragment } from 'react';
import { theme } from '../lib/theme';
import { getFollowups } from '../lib/followups';

// Canonical status enum for new/edited entries. Old blobs may still carry
// 'screening'/'interview' from before this enum existed -- STATUS_LABEL and
// statusColor() keep rendering those correctly, they're just not offered as
// choices going forward.
const STATUS_ORDER = ['applied', 'screen', 'loop', 'offer', 'rejected', 'cold'];
const STATUS_LABEL = {
  applied: 'Applied', screen: 'Screen', loop: 'Loop', offer: 'Offer', rejected: 'Rejected', cold: 'Cold',
  screening: 'Screening', interview: 'Interview' // legacy values, display-only
};
const TIER_OPTIONS = [
  { value: '', label: 'Tier —' },
  { value: 'unicorn', label: 'Unicorn/decacorn' },
  { value: 'global-tech', label: 'Global tech' },
  { value: 'google-meta', label: 'Google/Meta' },
  { value: 'other', label: 'Other' }
];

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

const PREP_PRIORITIES = [
  "Rehearse the Value Shipping story until it's fluent — your best 'product sense' evidence (pricing psychology, willingness-to-pay, choice architecture). Default answer for 'tell me about a project you're proud of.'",
  'Prepare a clean attribution breakdown for every headline number (₹250Cr+ GMV, ₹50Cr unlock, $2M savings) — exactly what you owned vs. what the team/org executed. Highest-risk gap if left unaddressed.',
  'Practice owning the ~15-month PM tenure directly and unapologetically — state the timeline plainly, then pivot immediately to depth of impact within that window.',
  'Build STAR-format deep-dives for your top 3-4 CV bullets per target company/role, matched to the CV variant (logistics vs. generic) you\'re using for that application.',
  'Match prep style to company tier before each loop — Amazon (Leadership Principles + written narratives), Google/Meta (structured product-sense frameworks), Indian unicorns (conversational, ownership-focused).'
];

const STAR_STORIES = [
  { title: 'Value Shipping', mechanism: 'A/B test offering a discount for slower, non-air shipping instead of charging a premium for speed — self-funded a +135 basis points D1 speed lift with zero net margin drag.', attribution: 'Your best signature story. Rehearse until it\'s under 90 seconds and fluent.' },
  { title: 'Demand Shaping / Search Speed', mechanism: 'Built a serviceability-speed engine and demand-shaping logic that surfaced faster-shipping styles higher in search rankings; cut latency ~40ms.', attribution: 'Broadens you beyond "ops PM" — lead with this for non-logistics companies.' },
  { title: 'Myntra Luxe GMV (₹250Cr+)', mechanism: "Enabling infrastructure behind Myntra's #1 strategic bet since late 2024 — Darveys ₹150Cr, PAN-verified orders ₹60Cr, SJIT MFB ₹40Cr, plus ₹50Cr via Fine-Jewelry returns.", attribution: 'Highest-scrutiny number on the CV. Know the exact breakdown, not just the total — a sharp interviewer will ask for it.' },
  { title: 'Polygon Serviceability', mechanism: 'Pincode-to-polygon migration of last-mile routing, co-architected with Ekart — ~40% fewer misroutes, ₹5-7Cr saved.', attribution: 'An alternate framing ("misroute 2.5%→1.58%") exists too — pick one number and stay consistent if pressed.' },
  { title: 'Oracle: RPC methodology + Jira consolidation', mechanism: 'Self-pioneered an RPC methodology that cut migration time 80% (later adopted org-wide); separately consolidated Jira environments to cut $2M+ in license costs.', attribution: 'Your best proof point for "how do you know you can succeed elsewhere" — a real prior ramp into a new domain.' }
];

const COMPANY_TIERS = [
  { tier: 'Large Indian unicorns/decacorns', companies: 'Flipkart (corporate), Swiggy, Zomato/Blinkit, PhonePe, CRED, Paytm, Meesho, Delhivery, Porter, Urban Company', odds: '~65-75%', style: 'Conversational, ownership-focused. Weighs IIM-A brand + quantified impact heavily, flexible on strict YOE.' },
  { tier: 'Global tech, broader PM ladders', companies: 'Amazon, Microsoft, Uber, LinkedIn', odds: '~30-40%', style: 'Amazon = Leadership Principles + written narratives. Constraint is PM-tenure banding, not comp ceiling.' },
  { tier: 'Google/Meta — normal lateral posting', companies: 'Google, Meta', odds: '~10-15%', style: 'Structured product-sense frameworks. Tenure/domain mismatch is the binding constraint.' },
  { tier: 'Google APM / Meta RPM programs', companies: 'Google, Meta (associate/rotational tracks)', odds: '~5-10%', style: 'Designed for short PM tenure + strong pedigree + ex-engineer background. Pursue as a targeted bet, not the primary strategy.' }
];

const PREP_PHASES = [
  { id: 'p1', title: 'Phase 1 · Story Fluency', tasks: [
    'Write the exact attribution breakdown for each headline number (what you owned vs. what the team/org executed)',
    'Rehearse the Value Shipping story out loud 3x until it\'s under 90 seconds and fluent',
    'Draft STAR-format write-ups for your top 4 CV bullets (logistics variant)',
    'Draft the "~15-month tenure" answer and say it out loud until it sounds confident, not apologetic'
  ]},
  { id: 'p2', title: 'Phase 2 · Mock Rounds', tasks: [
    'Run 1 product-sense mock interview (Exponent, a peer, or similar)',
    'Run 1 execution/metrics case (guesstimate or diagnose-a-metric-drop style)',
    'Run 1 behavioral loop covering "how do you know you can succeed elsewhere" using the Oracle→Myntra transition',
    'Get feedback specifically on the Myntra Luxe GMV story — it\'s the highest-scrutiny number'
  ]},
  { id: 'p3', title: 'Phase 3 · Tailor & Negotiate', tasks: [
    'Before each interview, re-check the company tier and adjust prep style + CV variant accordingly',
    'Prep 2-3 thoughtful, company-specific questions per interviewer',
    'Review comp bands for that company\'s tier before any compensation conversation',
    'Know your target going in: ~40% hike (~₹36.2L fixed) if the brand is strong — comp maximization matters less than brand for well-known companies'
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

function tasksForWeek(week, customTasks) {
  return [...week.tasks, ...((customTasks[week.id]) || [])];
}

// appliedAt is the new field name; `date` is what old entries used before
// this task widened the shape -- keep reading it as a fallback everywhere.
function appliedDate(a) { return a.appliedAt || a.date || ''; }

export default function JobsTrack({ data, onSave, editable }) {
  const tasks = data.tasks || {};
  const apps = data.apps || [];
  const contacts = data.contacts || [];
  const resDone = data.resDone || {};
  const customTasks = data.customTasks || {};
  const prepDone = data.prepDone || {};
  const starDone = data.starDone || {};
  const sprintDone = data.sprintDone || {};
  const [subtab, setSubtab] = useState('today');
  const [expandedWeek, setExpandedWeek] = useState(null);
  const [expandedApp, setExpandedApp] = useState(null);
  const [form, setForm] = useState({ company: '', role: '', appliedAt: new Date().toISOString().slice(0, 10), status: 'applied', tier: '', source: '' });
  const [contactForm, setContactForm] = useState({ name: '', company: '', role: '', alumniSource: '', channel: '', contactedAt: new Date().toISOString().slice(0, 10) });
  const [customTask, setCustomTask] = useState('');

  const patch = (next) => onSave({ ...data, ...next });

  const toggleTask = (key) => patch({ tasks: { ...tasks, [key]: !tasks[key] } });
  const addCustomTask = (weekId) => {
    if (!customTask.trim()) return;
    patch({ customTasks: { ...customTasks, [weekId]: [...(customTasks[weekId] || []), customTask.trim()] } });
    setCustomTask('');
  };
  const addApp = () => {
    if (!form.company || !form.role) return;
    patch({ apps: [...apps, { id: 'app_' + Date.now(), ...form, req: '', url: '', cvVariant: '', lastTouchAt: '', nextTouchAt: '', notes: '' }] });
    setForm({ ...form, company: '', role: '' });
  };
  const updateApp = (id, patchFields) => patch({ apps: apps.map(a => a.id === id ? { ...a, ...patchFields } : a) });
  const updateStatus = (id, status) => updateApp(id, { status });
  const deleteApp = (id) => patch({ apps: apps.filter(a => a.id !== id) });
  const toggleRes = (i) => patch({ resDone: { ...resDone, [i]: !resDone[i] } });
  const togglePrep = (i) => patch({ prepDone: { ...prepDone, [i]: !prepDone[i] } });
  const toggleStar = (i) => patch({ starDone: { ...starDone, [i]: !starDone[i] } });
  const toggleSprint = (key) => patch({ sprintDone: { ...sprintDone, [key]: !sprintDone[key] } });

  const addContact = () => {
    if (!contactForm.name) return;
    patch({ contacts: [...contacts, { id: 'c_' + Date.now(), ...contactForm, replied: false, nextTouchAt: '', notes: '' }] });
    setContactForm({ ...contactForm, name: '', company: '', role: '' });
  };
  const updateContact = (id, patchFields) => patch({ contacts: contacts.map(c => c.id === id ? { ...c, ...patchFields } : c) });
  const deleteContact = (id) => patch({ contacts: contacts.filter(c => c.id !== id) });

  const week = WEEKS[currentWeekIndex()];
  const boardApps = apps.filter(a => a.status !== 'rejected').slice().sort((a, b) => new Date(appliedDate(b)) - new Date(appliedDate(a))).slice(0, 6);
  const followups = getFollowups(data);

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
            <span><span style={{ ...s.pill, ...statusColor(a.status) }}>{STATUS_LABEL[a.status] || a.status}</span></span>
            <span>{appliedDate(a)}</span>
            <span style={{ color: '#8890A0' }}>{a.notes || '—'}</span>
          </div>
        ))}
      </div>

      <div style={s.tabs}>
        {['today', 'plan', 'apps', 'contacts', 'followups', 'prep', 'resources'].map(t => (
          <button key={t} onClick={() => setSubtab(t)} style={{ ...s.tabBtn, ...(subtab === t ? s.tabBtnActive : {}) }}>
            {t === 'today' ? 'Today' : t === 'plan' ? '7-Week Plan' : t === 'apps' ? 'Applications'
              : t === 'contacts' ? 'Contacts' : t === 'followups' ? `Follow-ups${followups.length ? ` (${followups.length})` : ''}`
              : t === 'prep' ? 'Interview Prep' : 'Resources'}
          </button>
        ))}
      </div>

      {subtab === 'today' && (
        <section style={s.section}>
          <div style={s.eyebrow}>{week.dates}</div>
          <h2 style={s.h2}>{week.title}</h2>
          {tasksForWeek(week, customTasks).map((t, i) => <TaskRow key={i} weekId={week.id} idx={i} text={t} tasks={tasks} onToggle={toggleTask} editable={editable} />)}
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
            <WeekAccordion key={w.id} week={w} taskList={tasksForWeek(w, customTasks)} tasks={tasks} onToggle={toggleTask} editable={editable}
              expanded={expandedWeek === w.id} onExpand={() => setExpandedWeek(expandedWeek === w.id ? null : w.id)} />
          ))}
        </section>
      )}

      {subtab === 'apps' && (
        <section style={s.section}>
          <div style={s.eyebrow}>Tracker</div>
          <h2 style={s.h2}>Applications</h2>
          {editable && (
            <>
              <div style={s.appForm}>
                <input style={s.input} placeholder="Company" value={form.company} onChange={e => setForm({ ...form, company: e.target.value })} />
                <input style={s.input} placeholder="Role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} />
                <input style={s.input} type="date" value={form.appliedAt} onChange={e => setForm({ ...form, appliedAt: e.target.value })} />
                <select style={s.input} value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  {STATUS_ORDER.map(st => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
                </select>
              </div>
              <div style={{ ...s.appForm, gridTemplateColumns: '1fr 1.6fr auto', marginTop: -8 }}>
                <select style={s.input} value={form.tier} onChange={e => setForm({ ...form, tier: e.target.value })}>
                  {TIER_OPTIONS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
                <input style={s.input} placeholder="Source (referral, cold, LinkedIn…)" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} />
                <button style={s.btn} onClick={addApp}>Add</button>
              </div>
            </>
          )}
          {apps.length === 0 && <div style={s.emptyRow}>No applications logged yet.</div>}
          {apps.length > 0 && (
            <table style={s.table}>
              <thead><tr><th>Company</th><th>Role</th><th>Applied</th><th>Status</th><th>Tier</th><th></th><th></th></tr></thead>
              <tbody>
                {apps.slice().sort((a, b) => new Date(appliedDate(b)) - new Date(appliedDate(a))).map(a => (
                  <Fragment key={a.id}>
                    <tr>
                      <td>{a.company}</td><td>{a.role}</td><td>{appliedDate(a)}</td>
                      <td>
                        {editable ? (
                          <select value={a.status} onChange={e => updateStatus(a.id, e.target.value)}>
                            {STATUS_ORDER.map(st => <option key={st} value={st}>{STATUS_LABEL[st]}</option>)}
                          </select>
                        ) : <span style={{ ...s.pill, ...statusColor(a.status) }}>{STATUS_LABEL[a.status] || a.status}</span>}
                      </td>
                      <td>{TIER_OPTIONS.find(t => t.value === a.tier)?.label.replace('Tier —', '—') || '—'}</td>
                      <td><button style={s.linkBtn} onClick={() => setExpandedApp(expandedApp === a.id ? null : a.id)}>{expandedApp === a.id ? 'Hide' : 'Details'}</button></td>
                      <td>{editable && <button style={s.del} onClick={() => deleteApp(a.id)}>×</button>}</td>
                    </tr>
                    {expandedApp === a.id && (
                      <tr>
                        <td colSpan={7} style={s.detailsCell}>
                          <div style={s.detailsGrid}>
                            <DetailField label="Req / level" value={a.req} editable={editable} onChange={v => updateApp(a.id, { req: v })} />
                            <DetailField label="Job URL" value={a.url} editable={editable} onChange={v => updateApp(a.id, { url: v })} />
                            <DetailField label="CV variant" value={a.cvVariant} editable={editable} onChange={v => updateApp(a.id, { cvVariant: v })} />
                            <DetailField label="Last touch" type="date" value={a.lastTouchAt} editable={editable} onChange={v => updateApp(a.id, { lastTouchAt: v })} />
                            <DetailField label="Next touch" type="date" value={a.nextTouchAt} editable={editable} onChange={v => updateApp(a.id, { nextTouchAt: v })} />
                            <DetailField label="Notes" value={a.notes} editable={editable} onChange={v => updateApp(a.id, { notes: v })} wide />
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {subtab === 'contacts' && (
        <section style={s.section}>
          <div style={s.eyebrow}>Network</div>
          <h2 style={s.h2}>Contacts</h2>
          {editable && (
            <>
              <div style={s.appForm}>
                <input style={s.input} placeholder="Name" value={contactForm.name} onChange={e => setContactForm({ ...contactForm, name: e.target.value })} />
                <input style={s.input} placeholder="Company" value={contactForm.company} onChange={e => setContactForm({ ...contactForm, company: e.target.value })} />
                <input style={s.input} placeholder="Role" value={contactForm.role} onChange={e => setContactForm({ ...contactForm, role: e.target.value })} />
                <input style={s.input} placeholder="Alumni source (IIM-A, Oracle…)" value={contactForm.alumniSource} onChange={e => setContactForm({ ...contactForm, alumniSource: e.target.value })} />
              </div>
              <div style={{ ...s.appForm, gridTemplateColumns: '1fr 1fr auto', marginTop: -8 }}>
                <input style={s.input} placeholder="Channel (LinkedIn, email…)" value={contactForm.channel} onChange={e => setContactForm({ ...contactForm, channel: e.target.value })} />
                <input style={s.input} type="date" value={contactForm.contactedAt} onChange={e => setContactForm({ ...contactForm, contactedAt: e.target.value })} />
                <button style={s.btn} onClick={addContact}>Add</button>
              </div>
            </>
          )}
          {contacts.length === 0 && <div style={s.emptyRow}>No contacts logged yet.</div>}
          {contacts.length > 0 && (
            <table style={s.table}>
              <thead><tr><th>Name</th><th>Company</th><th>Contacted</th><th>Replied</th><th>Next touch</th><th></th></tr></thead>
              <tbody>
                {contacts.slice().sort((a, b) => new Date(b.contactedAt) - new Date(a.contactedAt)).map(c => (
                  <tr key={c.id}>
                    <td>{c.name}</td>
                    <td>{c.company || '—'}</td>
                    <td>{c.contactedAt}</td>
                    <td><input type="checkbox" checked={!!c.replied} disabled={!editable} onChange={() => updateContact(c.id, { replied: !c.replied })} /></td>
                    <td>{editable ? <input style={s.dateCell} type="date" value={c.nextTouchAt || ''} onChange={e => updateContact(c.id, { nextTouchAt: e.target.value })} /> : (c.nextTouchAt || '—')}</td>
                    <td>{editable && <button style={s.del} onClick={() => deleteContact(c.id)}>×</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {subtab === 'followups' && (
        <section style={s.section}>
          <div style={s.eyebrow}>Needs attention</div>
          <h2 style={s.h2}>Follow-ups</h2>
          {followups.length === 0 && <div style={s.emptyRow}>Nothing needs a follow-up right now.</div>}
          {followups.map(f => (
            <div key={f.kind + f.id} style={s.followupRow}>
              <span style={{ ...s.followupKind, background: f.kind === 'app' ? '#EEF1FA' : '#F3EEFA', color: f.kind === 'app' ? '#3B5BA9' : '#7A4FC9' }}>{f.kind === 'app' ? 'App' : 'Contact'}</span>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{f.label}</div>
                <div style={{ fontSize: 12, color: theme.color.textMuted }}>{f.reason}</div>
              </div>
            </div>
          ))}
        </section>
      )}

      {subtab === 'prep' && (
        <>
          <section style={s.section}>
            <div style={s.eyebrow}>Do these first</div>
            <h2 style={s.h2}>Priority punch list</h2>
            {PREP_PRIORITIES.map((text, i) => (
              <div key={i} style={{ ...s.task, ...(prepDone[i] ? { opacity: 0.55 } : {}) }}>
                <input type="checkbox" checked={!!prepDone[i]} disabled={!editable} onChange={() => togglePrep(i)} />
                <label style={prepDone[i] ? { textDecoration: 'line-through' } : {}}>{i + 1}. {text}</label>
              </div>
            ))}
          </section>

          <section style={s.section}>
            <div style={s.eyebrow}>Rehearse these</div>
            <h2 style={s.h2}>STAR story bank</h2>
            {STAR_STORIES.map((story, i) => (
              <div key={i} style={s.storyCard}>
                <div style={s.storyHead}>
                  <input type="checkbox" checked={!!starDone[i]} disabled={!editable} onChange={() => toggleStar(i)} />
                  <span style={{ fontWeight: 700, ...(starDone[i] ? { textDecoration: 'line-through', color: theme.color.textFaint } : {}) }}>{story.title}</span>
                </div>
                <div style={s.storyBody}>{story.mechanism}</div>
                <div style={s.storyNote}>{story.attribution}</div>
              </div>
            ))}
          </section>

          <section style={s.section}>
            <div style={s.eyebrow}>Interview prep sprint</div>
            <h2 style={s.h2}>3-phase plan</h2>
            {PREP_PHASES.map(phase => (
              <div key={phase.id} style={s.week}>
                <div style={{ ...s.weekHead, cursor: 'default' }}>
                  <span style={{ fontWeight: 600 }}>{phase.title}</span>
                </div>
                <div style={{ padding: '4px 4px 12px' }}>
                  {phase.tasks.map((t, i) => {
                    const key = `${phase.id}:${i}`;
                    const done = !!sprintDone[key];
                    return (
                      <div key={i} style={{ ...s.task, ...(done ? { opacity: 0.55 } : {}) }}>
                        <input type="checkbox" checked={done} disabled={!editable} onChange={() => toggleSprint(key)} />
                        <label style={done ? { textDecoration: 'line-through' } : {}}>{t}</label>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>

          <section style={s.section}>
            <div style={s.eyebrow}>Reference</div>
            <h2 style={s.h2}>Company tiers &amp; odds</h2>
            {COMPANY_TIERS.map((t, i) => (
              <div key={i} style={s.tierRow}>
                <div style={s.tierTop}>
                  <span style={{ fontWeight: 700 }}>{t.tier}</span>
                  <span style={s.tierOdds}>{t.odds}</span>
                </div>
                <div style={s.tierCompanies}>{t.companies}</div>
                <div style={s.storyNote}>{t.style}</div>
              </div>
            ))}
            <div style={{ ...s.storyNote, marginTop: 12 }}>
              Current comp ~₹31.85L annualized · Target ~40% hike (~₹36.2L fixed) if the brand is strong · Market bands: PM 3-5yr ₹20-40L, Senior PM 5-8yr ₹35-60L+
            </div>
          </section>
        </>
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

function WeekAccordion({ week, taskList, tasks, onToggle, expanded, onExpand, editable }) {
  const doneCount = taskList.filter((_, i) => tasks[`${week.id}:${i}`]).length;
  return (
    <div style={s.week}>
      <div style={s.weekHead} onClick={onExpand}>
        <div><span style={{ fontWeight: 600 }}>{week.title}</span><div style={{ fontSize: 11, color: '#6B7280' }}>{week.dates}</div></div>
        <span style={{ color: '#3D8361' }}>{doneCount}/{taskList.length}</span>
      </div>
      {expanded && <div style={{ padding: '4px 4px 12px' }}>
        {taskList.map((t, i) => <TaskRow key={i} weekId={week.id} idx={i} text={t} tasks={tasks} onToggle={onToggle} editable={editable} />)}
      </div>}
    </div>
  );
}

function DetailField({ label, value, editable, onChange, type = 'text', wide }) {
  return (
    <div style={wide ? { gridColumn: '1 / -1' } : undefined}>
      <div style={s.detailLabel}>{label}</div>
      {editable
        ? <input style={s.input} type={type} value={value || ''} onChange={e => onChange(e.target.value)} />
        : <div style={s.detailValue}>{value || '—'}</div>}
    </div>
  );
}

function statusColor(status) {
  const map = {
    applied: { background: '#2E3A55', color: '#9DB4F0' },
    screening: { background: '#4A3A1C', color: '#E8A33D' },
    screen: { background: '#4A3A1C', color: '#E8A33D' },
    interview: { background: '#3A2E52', color: '#C6A8F0' },
    loop: { background: '#3A2E52', color: '#C6A8F0' },
    offer: { background: '#1E4231', color: '#6FD1A0' },
    rejected: { background: '#402626', color: '#E39494' },
    cold: { background: '#31353F', color: '#9AA0AE' }
  };
  return map[status] || {};
}

const s = {
  board: { background: theme.color.dark, color: '#F4F3EE', borderRadius: theme.radius.lg, padding: '18px 20px', marginBottom: 18, boxShadow: theme.shadow.raised },
  boardTop: { display: 'flex', justifyContent: 'space-between', fontSize: 11, letterSpacing: '.1em', color: '#9AA0AE', textTransform: 'uppercase', fontFamily: theme.font.mono, marginBottom: 8 },
  boardRow: { display: 'grid', gridTemplateColumns: '1.6fr 1fr 1fr 1fr', gap: 10, fontSize: 12.5, padding: '9px 0', borderTop: '1px solid rgba(255,255,255,0.1)', fontFamily: theme.font.mono, alignItems: 'center' },
  boardRowHead: { color: '#9AA0AE', fontSize: 10.5, textTransform: 'uppercase', borderTop: 'none' },
  emptyRow: { fontSize: 12, color: '#7A8093', padding: '14px 0', fontFamily: theme.font.mono },
  pill: { padding: '2px 8px', borderRadius: 3, fontWeight: 600, fontSize: 11 },
  tabs: { display: 'flex', gap: 6, marginBottom: 16, flexWrap: 'wrap' },
  tabBtn: { fontWeight: 600, fontSize: 13, padding: '7px 14px', borderRadius: theme.radius.sm, border: `1px solid ${theme.color.border}`, background: '#fff', color: theme.color.textMuted, cursor: 'pointer' },
  tabBtnActive: { background: theme.color.dark, color: '#fff', borderColor: theme.color.dark },
  section: { background: theme.color.surface, border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.lg, boxShadow: theme.shadow.card, padding: '20px 22px', marginBottom: 14 },
  eyebrow: { fontSize: 10.5, letterSpacing: '.1em', textTransform: 'uppercase', color: theme.color.textMuted, marginBottom: 4, fontFamily: theme.font.mono },
  h2: { fontFamily: theme.font.heading, fontSize: 18, margin: '0 0 14px', fontWeight: 600 },
  task: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '9px 0', borderBottom: `1px solid ${theme.color.border}` },
  addrow: { display: 'flex', gap: 8, marginTop: 12 },
  input: { flex: 1, padding: '9px 11px', border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.sm, fontSize: 13.5, width: '100%', boxSizing: 'border-box' },
  btn: { background: theme.color.dark, color: '#fff', border: 'none', borderRadius: theme.radius.sm, padding: '9px 16px', fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  linkBtn: { background: 'none', border: 'none', color: theme.color.text, textDecoration: 'underline', cursor: 'pointer', fontSize: 12, padding: 0 },
  week: { border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.md, marginBottom: 8, overflow: 'hidden' },
  weekHead: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', cursor: 'pointer', background: theme.color.bg },
  appForm: { display: 'grid', gridTemplateColumns: '1.3fr 1.3fr 1fr 1fr auto', gap: 8, marginBottom: 16 },
  table: { width: '100%', borderCollapse: 'collapse', fontSize: 13.5 },
  del: { background: 'none', border: 'none', color: theme.color.danger, cursor: 'pointer', fontSize: 16 },
  resGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 },
  resCard: { border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.md, padding: '12px 14px', display: 'flex', gap: 10 },
  resTag: { fontSize: 9.5, letterSpacing: '.06em', textTransform: 'uppercase', color: '#3B5BA9', background: '#EEF1FA', padding: '1px 6px', borderRadius: 3, display: 'inline-block', marginBottom: 5, fontFamily: theme.font.mono },
  storyCard: { border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.md, padding: '12px 14px', marginBottom: 8 },
  storyHead: { display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 },
  storyBody: { fontSize: 13, color: '#333', lineHeight: 1.5, marginBottom: 4 },
  storyNote: { fontSize: 11.5, color: theme.color.textMuted, fontStyle: 'italic', lineHeight: 1.5 },
  tierRow: { borderBottom: `1px solid ${theme.color.border}`, padding: '10px 0' },
  tierTop: { display: 'flex', justifyContent: 'space-between', marginBottom: 3 },
  tierOdds: { fontFamily: theme.font.mono, fontSize: 12.5, color: theme.color.success, fontWeight: 700 },
  tierCompanies: { fontSize: 12, color: theme.color.textMuted, marginBottom: 3 },
  detailsCell: { background: theme.color.bg, padding: '12px 14px', borderBottom: `1px solid ${theme.color.border}` },
  detailsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 },
  detailLabel: { fontSize: 10.5, letterSpacing: '.06em', textTransform: 'uppercase', color: theme.color.textMuted, marginBottom: 3, fontFamily: theme.font.mono },
  detailValue: { fontSize: 13 },
  dateCell: { padding: '4px 6px', border: `1px solid ${theme.color.border}`, borderRadius: 4, fontSize: 12.5 },
  followupRow: { display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 0', borderBottom: `1px solid ${theme.color.border}` },
  followupKind: { fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 4, flexShrink: 0, marginTop: 2 }
};
