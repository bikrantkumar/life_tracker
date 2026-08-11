import { getSupabase } from '../../../lib/supabase';
import { Resend } from 'resend';

// Same week plan as the frontend — keep in sync if you edit one, edit both.
const WEEKS = [
  { id: 'w1', title: 'Week 1 · Foundation', start: '2026-07-14' },
  { id: 'w2', title: 'Week 2 · Apply + Network', start: '2026-07-21' },
  { id: 'w3', title: 'Week 3 · Apply + Network', start: '2026-07-28' },
  { id: 'w4', title: 'Week 4 · First-round momentum', start: '2026-08-04' },
  { id: 'w5', title: 'Week 5 · Interview depth', start: '2026-08-11' },
  { id: 'w6', title: 'Week 6 · Interview depth + Close', start: '2026-08-18' },
  { id: 'w7', title: 'Week 7 · Decision & Close', start: '2026-08-25' }
];

function currentWeek() {
  const start = new Date('2026-07-14');
  const now = new Date();
  const diffDays = Math.floor((now - start) / 86400000);
  const idx = Math.max(0, Math.min(WEEKS.length - 1, Math.floor(diffDays / 7)));
  return WEEKS[idx];
}

function buildEmailHtml(week, apps) {
  const openApps = apps.filter(a => a.status !== 'rejected' && a.status !== 'offer');
  const needsFollowUp = openApps.filter(a => {
    if (!a.date) return false;
    const daysSince = Math.floor((new Date() - new Date(a.date)) / 86400000);
    return a.status === 'applied' && daysSince >= 7;
  });

  return `
    <div style="font-family:sans-serif;max-width:520px;">
      <h2 style="margin-bottom:4px;">Daily check-in — ${week.title}</h2>
      <p style="color:#666;font-size:14px;">Open your tracker and update today's progress.</p>
      <h3>In flight (${openApps.length})</h3>
      <ul>
        ${openApps.slice(0, 8).map(a => `<li>${a.company} — ${a.role} <em>(${a.status})</em></li>`).join('') || '<li>No active applications logged.</li>'}
      </ul>
      ${needsFollowUp.length ? `
        <h3>Follow up (applied 7+ days ago, no update)</h3>
        <ul>${needsFollowUp.map(a => `<li>${a.company} — ${a.role}</li>`).join('')}</ul>
      ` : ''}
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
  const { data: jobTracks, error } = await supabase
    .from('tracks')
    .select('user_id, data')
    .eq('entry_type', 'jobs');

  if (error) return res.status(500).json({ error: error.message });

  const week = currentWeek();
  const resend = new Resend(process.env.RESEND_API_KEY);
  const results = [];

  for (const track of jobTracks) {
    const { data: userData, error: userError } = await supabase.auth.admin.getUserById(track.user_id);
    if (userError || !userData?.user?.email) continue;

    const apps = track.data?.apps || [];
    const { error: sendError } = await resend.emails.send({
      from: process.env.REMINDER_FROM_EMAIL,
      to: userData.user.email,
      subject: `Job search check-in — ${week.title}`,
      html: buildEmailHtml(week, apps)
    });
    results.push({ email: userData.user.email, sent: !sendError });
  }

  return res.status(200).json({ ok: true, results });
}
