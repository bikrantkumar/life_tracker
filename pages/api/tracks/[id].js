import { getSupabase } from '../../../lib/supabase';
import { getUserFromToken } from '../../../lib/auth';

export default async function handler(req, res) {
  const user = await getUserFromToken(req);
  if (!user) return res.status(401).json({ error: 'Not signed in' });

  const { id } = req.query;
  const supabase = getSupabase();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('tracks')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (error) return res.status(404).json({ error: 'Track not found' });
    return res.status(200).json({ track: data });
  }

  if (req.method === 'PATCH') {
    const { data: body, label, emoji, color, sort_order } = req.body || {};
    const update = { updated_at: new Date().toISOString() };
    if (body !== undefined) update.data = body;
    if (label !== undefined) update.label = label;
    if (emoji !== undefined) update.emoji = emoji;
    if (color !== undefined) update.color = color;
    if (sort_order !== undefined) update.sort_order = sort_order;

    const { data, error } = await supabase
      .from('tracks')
      .update(update)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) return res.status(404).json({ error: 'Track not found' });
    return res.status(200).json({ track: data });
  }

  if (req.method === 'DELETE') {
    const { error } = await supabase
      .from('tracks')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) return res.status(500).json({ error: error.message });
    return res.status(204).end();
  }

  res.setHeader('Allow', ['GET', 'PATCH', 'DELETE']);
  res.status(405).end(`Method ${req.method} not allowed`);
}
