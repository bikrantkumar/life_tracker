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

// Matches the strategy in Desktop/Career/application-strategy.md and README.md
// (Aug 2026): Tier 1 unicorns are the training ground + leverage generator,
// Tier 2 (Amazon/Microsoft/Uber/LinkedIn) is the real target but tenure-gated,
// Tier 3 (Google/Meta APM/RPM) is a targeted bet. No fixed end date -- the
// last phase is open-ended on purpose (multi-cycle search, not a countdown).
const WEEKS = [
  { id: 'w1', title: 'Week 1 · Foundation & Launch Prep', dates: 'Aug 23-29', tasks: [
    'Turn on LinkedIn "Open to Work" (recruiter-only visibility, not the public banner)',
    'Set up job alerts for target titles -- Bengaluru + Remote India, past 24 hours',
    'Map 15 referral contacts via the LinkedIn Alumni tool (IIM Ahmedabad + Thapar University, filtered by target company)',
    'Draft the InMail template for messaging hiring managers directly'
  ]},
  { id: 'w2', title: 'Week 2 · First Applications Out', dates: 'Aug 30 - Sep 5', tasks: [
    'Milestone: LinkedIn optimized, ~15 referral contacts mapped, first 10 applications in',
    'Send first 10 applications -- mix of Tier 1 + Tier 2, right CV variant per role',
    'Send 5 referral outreaches via the alumni tool',
    'Send 2 InMails to hiring managers (not recruiters)',
    'Log every application and contact in the tracker'
  ]},
  { id: 'w3', title: 'Week 3 · Hold the Cadence', dates: 'Sep 6-12', tasks: [
    'Keep the weekly rhythm: 3-5 Tier 1 applications + 2-3 Tier 2 applications',
    '5 more referral outreaches, 2 more InMails',
    'Use Applicant Insights to triage -- top-tier ranking gets a tailored app, otherwise skip it',
    'Apply to PM2 / lateral-band reqs too, not just Senior PM -- widens the eligible pool'
  ]},
  { id: 'w4', title: 'Week 4 · First Recruiter Screens', dates: 'Sep 13-19', tasks: [
    'Milestone: first recruiter screens landing',
    'Prep company-specific notes for any screens booked',
    'Audit response rate -- if low, revisit CV targeting/level',
    "Keep applying at the same pace, don't slow down for early interviews",
    'Refresh LinkedIn headline + About section'
  ]},
  { id: 'w5', title: 'Week 5 · Interview Prep Ramps Up', dates: 'Sep 20-26', tasks: [
    "Rehearse the Value Shipping story out loud until it's under 3 minutes",
    'Write the attribution one-liner for every headline number (₹250Cr GMV, ₹50Cr, $2M, ₹4Cr, ₹3Cr, 30bps RTO)',
    'Draft the "~15-month tenure" answer, say it out loud until matter-of-fact',
    'Prepare thoughtful, company-specific questions for each interviewer'
  ]},
  { id: 'w6', title: 'Week 6 · First Tier 1 Loops', dates: 'Sep 27 - Oct 3', tasks: [
    'Milestone: first full Tier 1 loops -- your first real reps',
    'Run 1-2 mock product-sense interviews before your first real loop',
    'Fill in the STAR "Action" sections for Value Shipping and Demand Shaping',
    'Track feedback themes across loops, revise weak spots immediately',
    'Line up 2-3 references'
  ]},
  { id: 'w7', title: 'Week 7 · Loops Running in Parallel', dates: 'Oct 4-10', tasks: [
    'Push for 6-8 processes running in parallel, not sequential -- that creates offer-timing overlap',
    'Fill in STAR Actions for Myntra Luxe (highest-scrutiny number) and Polygon Serviceability',
    'Keep 1-2 backup applications warm in case timelines slip',
    'Continue Tier 1 loops, keep tracking feedback themes'
  ]},
  { id: 'w8', title: 'Week 8 · Toward the First Offer', dates: 'Oct 11-17', tasks: [
    'Review comp bands for your target tier before any comp conversation',
    'Prep your negotiation range using market data',
    'Fill in remaining STAR Actions (Fraud/RTO, Oracle)',
    'Keep the application/referral cadence going in the background'
  ]},
  { id: 'w9', title: 'Week 9+ · Leverage & Tier 2 Push', dates: 'Oct 18 onward', tasks: [
    'Milestone: Week 10-12 first Tier 1 offer realistic · Month 4+ go hard at Tier 2 with offers in hand',
    'When a Tier 1 offer lands, compare it on comp, scope, team, and growth',
    "Use a live offer as leverage to accelerate a stalled Tier 2 loop -- recruiters move when there's a deadline",
    'Go hard at Tier 2 applications once you have 4+ loops of practice and an offer in hand',
    'Keep notice period math in mind -- plan 2-3 months between offer and first day'
  ]}
];

// Week-by-week interview prep, aligned with the WEEKS job-search cadence
// above. Tasks are objects ({text, link?}) instead of plain strings so a
// task can carry a real reference link -- rendered by PrepWeekAccordion.
const PREP_WEEKS = [
  { id: 'pw1', title: 'Week 1 · Story Foundations', dates: 'Aug 23-29', tasks: [
    { text: "Rehearse the Value Shipping story out loud until it's under 3 minutes" },
    { text: 'Write the attribution one-liner for every headline number (₹250Cr GMV, ₹50Cr, $2M, ₹4Cr, ₹3Cr, 30bps RTO)' },
    { text: 'Draft the "~15-month tenure" answer, say it out loud until matter-of-fact' },
    { text: 'Reconcile the Polygon Serviceability numbers (40% fewer misroutes + ₹5-7Cr, vs. misroute 2.5%→1.58%) — pick which one you can defend' }
  ]},
  { id: 'pw2', title: 'Week 2 · Fill In the Story Bank', dates: 'Aug 30 - Sep 5', tasks: [
    { text: 'Fill in the Action for Value Shipping — how the idea came about, who you had to convince, the experiment design' },
    { text: 'Fill in the Action for Demand Shaping & Search Speed — ranking logic, the latency tradeoffs engineering raised' },
    { text: 'Read the Amazon Leadership Principles and map 2 stories to each relevant one', link: 'https://www.amazon.jobs/en/principles' }
  ]},
  { id: 'pw3', title: 'Week 3 · Company-Specific Layer', dates: 'Sep 6-12', tasks: [
    { text: 'Fill in the Action for Myntra Luxe — the highest-scrutiny number; be ready to draw the line between what you owned vs. inherited' },
    { text: 'Fill in the Action for Polygon Serviceability — how you drove alignment across Myntra/Ekart/Flipkart' },
    { text: 'Practice the Google/Meta structured product-sense framework (segmentation → pain points → solutions → prioritization → metrics)', link: 'https://www.tryexponent.com/courses/pm-interview' }
  ]},
  { id: 'pw4', title: 'Week 4 · Remaining Stories + First Mock', dates: 'Sep 13-19', tasks: [
    { text: 'Fill in the Action for Fraud/RTO — threshold tradeoffs, how you tuned for false positives' },
    { text: 'Fill in the Action for Oracle — your proof point for ramping into a new org' },
    { text: 'Run 1 mock interview end to end', link: 'https://www.tryexponent.com/' }
  ]},
  { id: 'pw5', title: 'Week 5 · First Loop Readiness', dates: 'Sep 20-26', tasks: [
    { text: 'Prep 2 STAR stories per relevant Amazon LP if one is on your calendar (Ownership, Customer Obsession, Dive Deep, Bias for Action, Deliver Results)' },
    { text: 'Prepare 2-3 thoughtful, company-specific questions per interviewer' },
    { text: 'Line up 2-3 references' }
  ]},
  { id: 'pw6', title: 'Week 6 · First Tier 1 Loops', dates: 'Sep 27 - Oct 3', tasks: [
    { text: "Run the loop — track feedback themes immediately after each round, don't let them go cold" },
    { text: 'Get feedback specifically on the Myntra Luxe story — the one most likely to draw pushback' },
    { text: 'Revise any story that landed flat before your next loop' }
  ]},
  { id: 'pw7', title: 'Week 7-8 · Parallel Loops & Negotiation Prep', dates: 'Oct 4-17', tasks: [
    { text: 'Keep 6-8 processes moving in parallel — that overlap is what creates real negotiation leverage' },
    { text: 'Review comp bands for your target tier before any comp conversation', link: 'https://www.levels.fyi/' },
    { text: 'Prep your negotiation range using market data', link: 'https://www.lennysnewsletter.com/' }
  ]},
  { id: 'pw8', title: 'Week 9+ · Leverage & Tier 2 Push', dates: 'Oct 18 onward', tasks: [
    { text: 'Use a live Tier 1 offer as leverage to accelerate a stalled Tier 2 loop' },
    { text: 'For Google APM / Meta RPM, lead with the engineer→PM transition and learning velocity in every answer' },
    { text: 'Re-check company tier before each new loop: Amazon = LPs + written narratives · Microsoft/Uber/LinkedIn = conversational + structured, emphasize scope not tenure · Google/Meta = structured frameworks · Tier 1 unicorns = conversational, ownership-focused' }
  ]}
];

// Full S/T/A/R scaffolds (from Desktop/Career/interview-prep/story-bank.md).
const STAR_STORIES = [
  { title: 'Value Shipping', situation: 'Faster (air) shipping cost significantly more per order; the standard e-commerce move — charge a premium for speed — frames speed as an upsell and depresses uptake.', action: 'Inverted the framing: offered a discount for customers opting into a slower, non-air delivery promise, instead of charging extra for the fast option. That measures true willingness-to-pay and lets savings from self-selected slow shipments fund the fast ones.', result: '+135 basis points D1 speed lift, self-funded with zero net margin drag. Launched in Delhi/Lucknow.', useFor: "Default answer for 'project you're proud of' — your best product-sense evidence." },
  { title: 'Demand Shaping / Search Speed', situation: 'Delivery speed drove conversion, but the search experience gave no visibility into which styles would actually ship fast to a given customer.', action: 'Built a serviceability-speed engine and demand-shaping ranking logic that surfaced faster-shipping styles higher, without degrading relevance.', result: '~40ms latency reduction; lifted conversion on speed-sensitive queries.', useFor: 'Most "core consumer product" story in the set — lead with this at Google/Meta/Microsoft/Uber/LinkedIn.' },
  { title: 'Myntra Luxe GMV (₹250Cr+)', situation: "Myntra Luxe became the company's top strategic bet from late 2024 — high-value orders need different fraud, verification, and returns handling than regular fashion e-commerce.", action: 'Built the last-mile/returns capabilities behind the vertical: PAN/high-value order verification, a serialized 2-way jewelry-returns flow, DSE-gated cohorts, seller-QC-gated refunds.', result: '₹250Cr+ annualized run-rate GMV enabled (Darveys ₹150Cr, PAN-verified ₹60Cr, SJIT MFB ₹40Cr), plus ₹50Cr via Fine-Jewelry returns.', useFor: 'Highest-scrutiny number on the CV — always frame with the Luxe context first, never state ₹250Cr bare, and know exactly what you owned vs. inherited.' },
  { title: 'Polygon Serviceability', situation: 'Last-mile serviceability was modeled on pincodes — coarse, and mismatched to actual courier delivery geography, causing misroutes.', action: 'Migrated the serviceability model from pincode-based to polygon-based, coordinating the change across Myntra, Ekart, and Flipkart.', result: '~40% fewer misroutes, ₹5-7Cr saved. (An alternate framing — misroute 2.5%→1.58% — exists in old drafts; pick one and stay consistent.)', useFor: 'Cross-organizational influence without authority + systems thinking. Strong for logistics-CV roles.' },
  { title: 'Fraud / RTO via ML Signals', situation: 'Return fraud and RTO losses were a material cost, especially on high-value orders.', action: 'Integrated ML-based Device Intelligence (fingerprint IDs + integrity signals) into returns adjudication, plus automated CoD-limit throttling for high-RTO cohorts.', result: '₹3Cr+ fraud losses cut, RTO reduced 30 basis points; separately recovered ₹4Cr+ in courier-billing leakage.', useFor: 'Shows comfort with ML/risk systems and the false-positive/customer-friction tradeoff — a real product judgment call.' },
  { title: 'Oracle → the Ramp-Into-a-New-Org Story', situation: 'Software Engineer at Oracle, owning auth, integrations, and platform tooling for 29K+ daily active users.', action: 'Self-pioneered an RPC-based migration methodology later taught across teams; consolidated Jira environments org-wide; led a 4-member team; mentored 5+ interns.', result: 'Fast-track promotion in 12 months (vs ~36-month average); top 1%ile customer feedback; $2M+ license-cost reduction; 80% faster migrations.', useFor: "Use for 'tell me about yourself' and — most usefully — as proof you can ramp successfully in a new organization." }
];

// Matches README.md's "no compromise, multi-cycle" framing: Tier 1 is
// practice + leverage, Tier 2 is the actual target (tenure-gated, resolves
// with time), Tier 3 is a targeted bet via APM/RPM rather than the main plan.
const COMPANY_TIERS = [
  { tier: 'Tier 1 — training ground + leverage', companies: 'Flipkart (corporate), Swiggy/Instamart, Zomato/Blinkit, PhonePe, CRED, Paytm, Meesho, Delhivery, Porter, Urban Company', note: 'Best profile match, flexible on strict YOE. Move first — reps here make you sharper for Tier 2, and a live offer is your best leverage to accelerate a stalled Tier 2 loop.' },
  { tier: 'Tier 2 — the actual target', companies: 'Amazon, Microsoft, Uber, LinkedIn', note: 'Strong brands, tenure-gated banding. The real constraint is PM tenure, not comp — and it resolves on its own every month at Myntra. Apply to PM2/lateral-band reqs, not just Senior PM.' },
  { tier: 'Tier 3 — targeted shots', companies: 'Google, Meta — specifically Google APM / Meta RPM', note: 'Hardest tier; not the main plan. APM/RPM programs are built for short PM tenure + strong technical/MBA pedigree — a better fit than a normal lateral senior-PM req.' }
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
  const start = new Date('2026-08-23');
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
  const [subtab, setSubtab] = useState('today');
  const [expandedWeek, setExpandedWeek] = useState(null);
  const [expandedPrepWeek, setExpandedPrepWeek] = useState(null);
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
  const togglePrep = (key) => patch({ prepDone: { ...prepDone, [key]: !prepDone[key] } });
  const toggleStar = (i) => patch({ starDone: { ...starDone, [i]: !starDone[i] } });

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
          <button key={t} className="btn-hover" onClick={() => setSubtab(t)} style={{ ...s.tabBtn, ...(subtab === t ? s.tabBtnActive : {}) }}>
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
          <div style={s.eyebrow}>Aug 23 onward</div>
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
            <div style={s.eyebrow}>Expand a week, check off as you go</div>
            <h2 style={s.h2}>Interview prep, week by week</h2>
            {PREP_WEEKS.map(w => (
              <PrepWeekAccordion key={w.id} week={w} prepDone={prepDone} onToggle={togglePrep} editable={editable}
                expanded={expandedPrepWeek === w.id} onExpand={() => setExpandedPrepWeek(expandedPrepWeek === w.id ? null : w.id)} />
            ))}
          </section>

          <section style={s.section}>
            <div style={s.eyebrow}>Reference — rehearse these</div>
            <h2 style={s.h2}>STAR story bank</h2>
            {STAR_STORIES.map((story, i) => (
              <div key={i} style={s.storyCard}>
                <div style={s.storyHead}>
                  <input type="checkbox" checked={!!starDone[i]} disabled={!editable} onChange={() => toggleStar(i)} />
                  <span style={{ fontWeight: 700, ...(starDone[i] ? { textDecoration: 'line-through', color: theme.color.textFaint } : {}) }}>{story.title}</span>
                </div>
                <div style={s.storyRow}><b>S</b> — {story.situation}</div>
                <div style={s.storyRow}><b>A</b> — {story.action}</div>
                <div style={s.storyRow}><b>R</b> — {story.result}</div>
                <div style={s.storyNote}>{story.useFor}</div>
              </div>
            ))}
          </section>

          <section style={s.section}>
            <div style={s.eyebrow}>Reference</div>
            <h2 style={s.h2}>Company tiers &amp; strategy</h2>
            <div style={{ ...s.storyNote, marginBottom: 12 }}>
              ⚠️ Most Tier 2 companies enforce a 6-12 month cooldown after a failed loop — don't go in cold. That's why Tier 1 comes first.
            </div>
            {COMPANY_TIERS.map((t, i) => (
              <div key={i} style={s.tierRow}>
                <div style={{ fontWeight: 700 }}>{t.tier}</div>
                <div style={s.tierCompanies}>{t.companies}</div>
                <div style={s.storyNote}>{t.note}</div>
              </div>
            ))}
            <div style={{ ...s.storyNote, marginTop: 12 }}>
              Only strong, well-known brands — comp is the secondary consideration. Target ~40% hike (~₹36.2L fixed) if the brand is strong; willing to extend the timeline to get there.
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
      <div className="row-hover" style={s.weekHead} onClick={onExpand}>
        <div><span style={{ fontWeight: 600 }}>{week.title}</span><div style={{ fontSize: 11, color: '#6B7280' }}>{week.dates}</div></div>
        <span style={{ color: '#3D8361' }}>{doneCount}/{taskList.length}</span>
      </div>
      {expanded && <div style={{ padding: '4px 4px 12px' }}>
        {taskList.map((t, i) => <TaskRow key={i} weekId={week.id} idx={i} text={t} tasks={tasks} onToggle={onToggle} editable={editable} />)}
      </div>}
    </div>
  );
}

function PrepWeekAccordion({ week, prepDone, onToggle, expanded, onExpand, editable }) {
  const doneCount = week.tasks.filter((_, i) => prepDone[`${week.id}:${i}`]).length;
  return (
    <div style={s.week}>
      <div className="row-hover" style={s.weekHead} onClick={onExpand}>
        <div><span style={{ fontWeight: 600 }}>{week.title}</span><div style={{ fontSize: 11, color: '#6B7280' }}>{week.dates}</div></div>
        <span style={{ color: '#3D8361' }}>{doneCount}/{week.tasks.length}</span>
      </div>
      {expanded && <div style={{ padding: '4px 4px 12px' }}>
        {week.tasks.map((t, i) => {
          const key = `${week.id}:${i}`;
          const done = !!prepDone[key];
          return (
            <div key={i} style={{ ...s.task, ...(done ? { opacity: 0.55 } : {}) }}>
              <input type="checkbox" checked={done} disabled={!editable} onChange={() => onToggle(key)} />
              <label style={{ flex: 1, ...(done ? { textDecoration: 'line-through' } : {}) }}>{t.text}</label>
              {t.link && <a href={t.link} target="_blank" rel="noopener noreferrer" style={s.taskLink}>Link ↗</a>}
            </div>
          );
        })}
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
  storyCard: { border: `1px solid ${theme.color.border}`, borderRadius: theme.radius.md, padding: '14px 16px', marginBottom: 8 },
  storyHead: { display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 },
  storyRow: { fontSize: 13, color: '#333', lineHeight: 1.55, marginBottom: 5 },
  storyNote: { fontSize: 11.5, color: theme.color.textMuted, fontStyle: 'italic', lineHeight: 1.5, marginTop: 4 },
  tierRow: { borderBottom: `1px solid ${theme.color.border}`, padding: '10px 0' },
  tierCompanies: { fontSize: 12, color: theme.color.textMuted, margin: '3px 0' },
  taskLink: { fontSize: 11.5, fontWeight: 600, color: '#3B5BA9', textDecoration: 'none', flexShrink: 0, whiteSpace: 'nowrap' },
  detailsCell: { background: theme.color.bg, padding: '12px 14px', borderBottom: `1px solid ${theme.color.border}` },
  detailsGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 },
  detailLabel: { fontSize: 10.5, letterSpacing: '.06em', textTransform: 'uppercase', color: theme.color.textMuted, marginBottom: 3, fontFamily: theme.font.mono },
  detailValue: { fontSize: 13 },
  dateCell: { padding: '4px 6px', border: `1px solid ${theme.color.border}`, borderRadius: 4, fontSize: 12.5 },
  followupRow: { display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 0', borderBottom: `1px solid ${theme.color.border}` },
  followupKind: { fontSize: 10.5, fontWeight: 700, padding: '2px 7px', borderRadius: 4, flexShrink: 0, marginTop: 2 }
};
