import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

const sendVerificationEmail = async (email: string, code: string) => {
  const apiKey = Deno.env.get('BREVO_API_KEY');
  const fromName = Deno.env.get('BREVO_FROM_NAME');
  const fromEmail = Deno.env.get('BREVO_FROM_EMAIL');

  if (!apiKey || !fromName || !fromEmail) {
    console.error('Brevo email configuration is incomplete.');
    return false;
  }

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: fromName, email: fromEmail },
        to: [{ email }],
        subject: 'Your Miaoda verification code',
        htmlContent: `<p>Your Miaoda verification code is <strong>${code}</strong>.</p><p>This code expires in 10 minutes.</p>`,
      }),
    });

    if (!response.ok) {
      console.error('Brevo email error:', response.status, await response.text());
      return false;
    }

    return true;
  } catch (error) {
    console.error('Brevo email error:', error);
    return false;
  }
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const { email, code, resend } = await req.json();
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    if (!cleanEmail) return json({ error: 'Email is required.' }, 400);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const { data: profile } = await admin
      .from('profiles')
      .select('id, email_verified')
      .ilike('email', cleanEmail)
      .maybeSingle();

    if (!profile) return json({ error: 'No account found for that email address.' }, 404);
    if (profile.email_verified) return json({ success: true, already_verified: true });

    if (resend) {
      const newCode = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      const { error: codeError } = await admin
        .from('email_verifications')
        .upsert({ user_id: profile.id, code: newCode, expires_at: expiresAt }, { onConflict: 'user_id' });
      if (codeError) return json({ success: true, expires_at: expiresAt });

      const emailSent = await sendVerificationEmail(cleanEmail, newCode);
      return json({
        success: true,
        expires_at: expiresAt,
        email_sent: emailSent,
        message: emailSent
          ? 'Email delivery is configured and the verification email was sent.'
          : 'Email delivery is not configured or failed.',
      });
    }

    const cleanCode = String(code ?? '').trim();
    if (!/^\d{6}$/.test(cleanCode)) return json({ error: 'Enter the 6-digit verification code.' }, 400);

    const { data: record } = await admin
      .from('email_verifications')
      .select('code, expires_at')
      .eq('user_id', profile.id)
      .maybeSingle();

    if (!record) return json({ error: 'No verification code is active. Request a new one.' }, 400);
    if (new Date(record.expires_at).getTime() < Date.now()) {
      return json({ error: 'That code has expired. Request a new one.' }, 400);
    }
    if (record.code !== cleanCode) return json({ error: 'Incorrect verification code.' }, 400);

    const { error: updateError } = await admin
      .from('profiles')
      .update({ email_verified: true })
      .eq('id', profile.id);

    if (updateError) return json({ error: updateError.message }, 500);

    await admin.from('email_verifications').delete().eq('user_id', profile.id);

    return json({ success: true, verified: true });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
