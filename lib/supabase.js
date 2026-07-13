import { createClient } from '@supabase/supabase-js';

// Server-side client using the service role key (never expose this key to the browser).
export function getSupabase() {
  return createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_KEY,
    { auth: { persistSession: false } }
  );
}
