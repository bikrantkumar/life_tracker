import { createClient } from '@supabase/supabase-js';

// Browser-side client using the public anon key (safe to expose -- distinct
// from the service-role key in lib/supabase.js, which never leaves the server).
// Used only for auth: sign in, sign out, session lookup.
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);
