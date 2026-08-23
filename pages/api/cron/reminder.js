import { getSupabase } from '../../../lib/supabase';
import { getFollowups } from '../../../lib/followups';
import { Resend } from 'resend';

// Same week plan as the frontend — keep in sync if you edit one, edit both.
const WEEKS = [
  { id: 'w1', title: 'Week 1 · Foundation & Launch Prep', start: '2026-07-14' },
  { id: 'w2', title: 'Week 2 · First Applications Out', start: '2026-07-21' },
  { id: 'w3', title: 'Week 3 · Hold the Cadence', start: '2026-07-28' },
  { id: 'w4', title: 'Week 4 · First Recruiter Screens', start: '2026-08-04' },
  { id: 'w5', title: 'Week 5 · Interview Prep Ramps Up', start: '2026-08-11' },
  { id: 'w6', title: 'Week 6 · First Tier 1 Loops', start: '2026-08-18' },
  { id: 'w7', title: 'Week 7 · Loops Running in Parallel', start: '2026-08-25' },
  { id: 'w8', title: 'Week 8 · Toward the First Offer', start: '2026-09-01' },
  { id: 'w9', title: 'Week 9+ · Leverage & Tier 2 Push', start: '2026-09-08' }
];

function currentWeek() {
  const start = new Date('2026-07-14');
  const now = new Date();
  const diffDays = Math.floor((now - start) / 86400000);
  const idx = Math.max(0, Math.min(WEEKS.length - 1, Math.floor(diffDays / 7)));
  return WEEKS[idx];
}

// Same "In flight" / "Follow up" content as before, just extracted into a
// fragment instead of a full standalone email so it can sit alongside other
// sections.
function buildJobsSectionHtml(apps) {
  const openApps = apps.filter(a => a.status !== 'rejected' && a.status !== 'offer');
  const needsFollowUp = openApps.filter(a => {
    if (!a.date) return false;
    const daysSince = Math.floor((new Date() - new Date(a.date)) / 86400000);
    return a.status === 'applied' && daysSince >= 7;
  });

  return `
    <h3>In flight (${openApps.length})</h3>
    <ul>
      ${openApps.slice(0, 8).map(a => `<li>${a.company} — ${a.role} <em>(${a.status})</em></li>`).join('') || '<li>No active applications logged.</li>'}
    </ul>
    ${needsFollowUp.length ? `
      <h3>Follow up (applied 7+ days ago, no update)</h3>
      <ul>${needsFollowUp.map(a => `<li>${a.company} — ${a.role}</li>`).join('')}</ul>
    ` : ''}
  `;
}

// One entry per checklist track that still has open items today (capped at
// 3, since the point is a nudge, not a wall of text). Tracks that are fully
// complete today are left out entirely; returns null if nothing to show.
function buildChecklistSectionHtml(checklistTracks, todayIso) {
  const parts = [];

  for (const track of checklistTracks) {
    const items = track.data?.items || [];
    const todayLog = (track.data?.log || {})[todayIso] || {};
    const incomplete = items.filter(i => !todayLog[i.id]).slice(0, 3);
    if (incomplete.length === 0) continue;

    parts.push(`
      <p style="margin:14px 0 4px;"><strong>${track.label}</strong></p>
      <ul>${incomplete.map(i => `<li>${i.label}</li>`).join('')}</ul>
    `);
  }

  if (parts.length === 0) return null;
  return `<h3>Checklist</h3>${parts.join('')}`;
}

// Third section: nudges from the pure getFollowups() rules (stale applied
// apps, screens gone quiet, contacts with no reply, anything due today).
function buildFollowupsSectionHtml(jobsTrack) {
  if (!jobsTrack) return null;
  const followups = getFollowups(jobsTrack.data);
  if (followups.length === 0) return null;

  return `
    <h3>Follow-ups</h3>
    <ul>${followups.map(f => `<li>${f.label} — ${f.reason}</li>`).join('')}</ul>
  `;
}

function buildEmailHtml(week, jobsHtml, checklistHtml, followupsHtml) {
  return `
    <div style="font-family:sans-serif;max-width:520px;">
      <h2 style="margin-bottom:4px;">Daily check-in — ${week.title}</h2>
      <p style="color:#666;font-size:14px;">Open your tracker and update today's progress.</p>
      ${jobsHtml || ''}
      ${checklistHtml || ''}
      ${followupsHtml || ''}
      <p><a href="${process.env.APP_URL}">Open your tracker →</a></p>
    </div>
  `;
}

export default async function handler(req, res) {
  // Protect the endpoint so only Vercel's cron (or you, with the secret) can trigger it.
  const auth = req.headers.authorization;
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabase = getSupabase();
  const { data: relevantTracks, error } = await supabase
    .from('tracks')
    .select('user_id, entry_type, label, data')
    .in('entry_type', ['jobs', 'checklist']);

  if (error) return res.status(500).json({ error: error.message });

  const byUser = new Map();
  for (const track of relevantTracks) {
    if (!byUser.has(track.user_id)) byUser.set(track.user_id, { jobs: null, checklists: [] });
    const entry = byUser.get(track.user_id);
    if (track.entry_type === 'jobs') entry.jobs = track;
    else entry.checklists.push(track);
  }

  const week = currentWeek();
  const todayIso = new Date().toISOString().slice(0, 10);
  const resend = new Resend(process.env.RESEND_API_KEY);
  const results = [];

  for (const [userId, { jobs, checklists }] of byUser) {
    const jobsHtml = jobs ? buildJobsSectionHtml(jobs.data?.apps || []) : null;
    const checklistHtml = buildChecklistSectionHtml(checklists, todayIso);
    const followupsHtml = buildFollowupsSectionHtml(jobs);

    // Nothing worth emailing about for this user today.
    if (!jobsHtml && !checklistHtml && !followupsHtml) continue;

    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(userId);
    if (userError || !userData?.user?.email) continue;

    const { error: sendError } = await resend.emails.send({
      from: process.env.REMINDER_FROM_EMAIL,
      to: userData.user.email,
      subject: `Job search check-in — ${week.title}`,
      html: buildEmailHtml(week, jobsHtml, checklistHtml, followupsHtml)
    });
    results.push({ email: userData.user.email, sent: !sendError });
  }

  return res.status(200).json({ ok: true, results });
}
