import { getSupabase } from './supabase';

// Verifies the bearer token on an incoming API request and returns the
// authenticated Supabase user, or null. Every API route that reads/writes
// user data must call this first and 401 if it returns null.
export async function getUserFromToken(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;

  const { data, error } = await getSupabase().auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

export function isAdminEmail(email) {
  return !!email && email.toLowerCase() === (process.env.ADMIN_EMAIL || '').toLowerCase();
}
