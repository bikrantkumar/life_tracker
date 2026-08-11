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

  const { data: existingTracks } = await supabase.from('tracks').select('id').eq('user_id', authUser.id).limit(1);
  if (existingTracks && existingTracks.length > 0) {
    return res.status(200).json({ ok: true, skipped: true, reason: 'Tracks already exist for this user', userId: authUser.id });
  }

  const { data: old, error: oldError } = await supabase
    .from('tracker_data')
    .select('jobs, tracks')
    .eq('id', 1)
    .single();
  if (oldError) return res.status(500).json({ error: oldError.message });

  const rows = [];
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

  const { data: inserted, error: insertError } = await supabase.from('tracks').insert(rows).select();
  if (insertError) return res.status(500).json({ error: insertError.message });

  return res.status(200).json({ ok: true, userId: authUser.id, tracksCreated: inserted.length });
}
