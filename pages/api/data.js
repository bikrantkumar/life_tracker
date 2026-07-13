import { getSupabase } from '../../lib/supabase';

export default async function handler(req, res) {
  const supabase = getSupabase();

  if (req.method === 'GET') {
    const { data, error } = await supabase
      .from('tracker_data')
      .select('jobs, tracks')
      .eq('id', 1)
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json(data);
  }

  if (req.method === 'POST') {
    // Any write requires the shared edit token, so a view-only link you
    // share with family can't be used to change data -- only to read it.
    const token = req.headers['x-edit-token'];
    if (!process.env.EDIT_PASSWORD || token !== process.env.EDIT_PASSWORD) {
      return res.status(401).json({ error: 'Invalid or missing edit password' });
    }

    const { jobs, tracks } = req.body;
    const update = { updated_at: new Date().toISOString() };
    if (jobs !== undefined) update.jobs = jobs;
    if (tracks !== undefined) update.tracks = tracks;

    const { error } = await supabase
      .from('tracker_data')
      .update(update)
      .eq('id', 1);

    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true });
  }

  res.setHeader('Allow', ['GET', 'POST']);
  res.status(405).end(`Method ${req.method} not allowed`);
}
