import { getSupabase } from '../../../lib/supabase';
import { getUserFromToken, isAdminEmail } from '../../../lib/auth';
import { Resend } from 'resend';

function randomPassword() {
  return Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return res.status(405).end(`Method ${req.method} not allowed`);
  }

  const user = await getUserFromToken(req);
  if (!user || !isAdminEmail(user.email)) return res.status(403).json({ error: 'Admin only' });

  const { email, displayName } = req.body || {};
  if (!email) return res.status(400).json({ error: 'email is required' });

  const supabase = getSupabase();
  const tempPassword = randomPassword();

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password: tempPassword,
    email_confirm: true,
    user_metadata: displayName ? { display_name: displayName } : undefined
  });

  if (error) return res.status(500).json({ error: error.message });

  if (process.env.RESEND_API_KEY) {
    const resend = new Resend(process.env.RESEND_API_KEY);
    const appUrl = process.env.APP_URL || 'http://localhost:3000';
    await resend.emails.send({
      from: process.env.REMINDER_FROM_EMAIL,
      to: email,
      subject: "You've been invited to Bikrant Life Tracker",
      html: `
        <div style="font-family:sans-serif;max-width:480px;">
          <h2>You're invited</h2>
          <p>${user.email} invited you to track your goals alongside them.</p>
          <p><strong>Login:</strong> ${email}<br/><strong>Temporary password:</strong> ${tempPassword}</p>
          <p><a href="${appUrl}/login">Sign in →</a> then change your password from your profile once you're in.</p>
        </div>
      `
    });
  }

  return res.status(200).json({ ok: true, userId: data.user.id, tempPassword });
}
