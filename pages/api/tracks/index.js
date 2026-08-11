import { getSupabase } from '../../../lib/supabase';
import { getUserFromToken } from '../../../lib/auth';
import { entryTypeById } from '../../../lib/entryTypes';

export default async function handler(req, res) {
  const user = await getUserFromToken(req);
  if (!user) return res.status(401).json({ error: 'Not signed in' });

  const supabase = getSupabase();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('tracks')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ tracks: data });
  }

  if (req.method === 'POST') {
    const { label, emoji, color, entry_type } = req.body || {};
    if (!label || !entry_type) return res.status(400).json({ error: 'label and entry_type are required' });

    const type = entryTypeById(entry_type);
    const { data, error } = await supabase
      .from('tracks')
      .insert({
        user_id: user.id,
        label,
        emoji: emoji || '📌',
        color: color || '#3B5BA9',
        entry_type: type.id,
        data: type.emptyData
      })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ track: data });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${req.method} not allowed`);
}
