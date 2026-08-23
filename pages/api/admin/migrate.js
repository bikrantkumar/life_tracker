import { getSupabase } from '../../../lib/supabase';

// One-time migration: moves the old single-row tracker_data into per-user
// `tracks` rows for Bikrant's account. Confirmed via EDIT_PASSWORD (the old
// shared edit password) rather than a session token, since this runs before
// anyone has a real login yet. Safe to delete once you've run it.
const LEGACY_TRACKS = [
  { id: 'home', label: 'Home Upgrade', emoji: '🏠', color: '#B4783C' },
  { id: 'upskilling', label: 'Upskilling', emoji: '📚', color: '#5B7FDB' },
  { id: 'hobbies', label: 'Hobbies', emoji: '🎸', color: '#9B6BC9' },
  { id: 'fitness', label: 'Fitness', emoji: '🏋️', color: '#3D8361' },
  { id: 'projects', label: 'Personal Projects', emoji: '🛠️', color: '#C9895B' },
  { id: 'business', label: 'Business', emoji: '📈', color: '#D65F5F' }
];

// Extra tracks seeded independently of the one-time legacy migration above --
// each is added if missing (matched by label), regardless of whether the
// legacy migration has already run. Keeps this endpoint reusable as a
// general "make sure my seed tracks exist" call, not just a one-shot.
const LLM_TRACK_LABEL = 'LLM / GenAI';
const LLM_TRACK_SEED = {
  label: LLM_TRACK_LABEL,
  emoji: '🤖',
  color: '#2A9D8F',
  entry_type: 'checklist',
  data: {
    items: [
      { id: 'llm_1', label: 'Pick one real use case on the tracker (not a chatbot)' },
      { id: 'llm_2', label: 'Ship v1 against the Anthropic API with structured JSON output' },
      { id: 'llm_3', label: 'Build a 20-case test set and measure output quality' },
      { id: 'llm_4', label: 'Add one guardrail — failure fallback, cost cap, or refusal handling' },
      { id: 'llm_5', label: 'Instrument it: latency, cost per call, failure rate' },
      { id: 'llm_6', label: 'Write the 200-word PM story — user problem, tradeoffs, metric moved' },
      { id: 'llm_7', label: 'Add one bullet to both CV variants' }
    ],
    log: {}
  }
};

// A goal appended to the existing "Personal Projects" (checkins) track for
// the tracker build itself -- matches that track's existing goal shape
// exactly ({id, text, target, done}), added only if not already present.
const PROJECTS_TRACK_LABEL = 'Personal Projects';
const TRACKER_GOAL_TEXT = 'Build the Life Tracker app (multi-user, LLM track, job-pipeline follow-ups)';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} not allowed`);
  }

  const token = req.headers['x-edit-token'];
  if (!process.env.EDIT_PASSWORD || token !== process.env.EDIT_PASSWORD) {
    return res.status(401).json({ error: 'Invalid or missing edit password' });
  }

  const email = process.env.ADMIN_EMAIL;
  if (!email) return res.status(500).json({ error: 'ADMIN_EMAIL is not set' });

  const supabase = getSupabase();

  // Already migrated? Don't duplicate.
  const { data: existingUsers } = await supabase.auth.admin.listUsers();
  let authUser = existingUsers?.users?.find(u => u.email?.toLowerCase() === email.toLowerCase());

  if (!authUser) {
    const tempPassword = Math.random().toString(36).slice(2, 12);
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true
    });
    if (error) return res.status(500).json({ error: error.message });
    authUser = data.user;
  }

  const { data: existingTracks } = await supabase.from('tracks').select('id, label, data').eq('user_id', authUser.id);
  const existingLabels = new Set((existingTracks || []).map(t => t.label));
  const rows = [];
  let updated = 0;

  // One-time legacy migration: only for a user with zero tracks (moves the
  // old single-row tracker_data blob across). Never re-runs once any track
  // exists, so it can't clobber real edits made since.
  if (!existingTracks || existingTracks.length === 0) {
    const { data: old, error: oldError } = await supabase
      .from('tracker_data')
      .select('jobs, tracks')
      .eq('id', 1)
      .single();
    if (oldError) return res.status(500).json({ error: oldError.message });

    rows.push({
      user_id: authUser.id,
      label: 'Job Search',
      emoji: '🧭',
      color: '#3B5BA9',
      entry_type: 'jobs',
      data: old.jobs || {},
      sort_order: 0
    });

    LEGACY_TRACKS.forEach((t, i) => {
      rows.push({
        user_id: authUser.id,
        label: t.label,
        emoji: t.emoji,
        color: t.color,
        entry_type: 'checkins',
        data: (old.tracks && old.tracks[t.id]) || { goals: [], checkins: [] },
        sort_order: i + 1
      });
    });
  }

  // Extra seed tracks: added independently, by label, whether or not the
  // legacy migration above ran this time.
  if (!existingLabels.has(LLM_TRACK_LABEL)) {
    rows.push({
      user_id: authUser.id,
      ...LLM_TRACK_SEED,
      sort_order: existingTracks.length + rows.length
    });
  }

  if (rows.length > 0) {
    const { error: insertError } = await supabase.from('tracks').insert(rows).select();
    if (insertError) return res.status(500).json({ error: insertError.message });
  }

  // Append the tracker-build goal to the existing projects track, if it's
  // there and doesn't already have it. This updates an existing row rather
  // than inserting a new track.
  const projectsTrack = (existingTracks || []).find(t => t.label === PROJECTS_TRACK_LABEL);
  if (projectsTrack) {
    const goals = projectsTrack.data?.goals || [];
    const alreadyThere = goals.some(g => g.text === TRACKER_GOAL_TEXT);
    if (!alreadyThere) {
      const nextData = { ...projectsTrack.data, goals: [...goals, { id: 'g_' + Date.now(), text: TRACKER_GOAL_TEXT, target: '', done: false }] };
      const { error: updateError } = await supabase
        .from('tracks')
        .update({ data: nextData, updated_at: new Date().toISOString() })
        .eq('id', projectsTrack.id);
      if (updateError) return res.status(500).json({ error: updateError.message });
      updated = 1;
    }
  }

  if (rows.length === 0 && updated === 0) {
    return res.status(200).json({ ok: true, skipped: true, reason: 'Nothing new to seed', userId: authUser.id });
  }

  return res.status(200).json({ ok: true, userId: authUser.id, tracksCreated: rows.length, tracksUpdated: updated });
}
