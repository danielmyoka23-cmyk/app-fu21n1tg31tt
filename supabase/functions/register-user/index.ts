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

const USERNAME_RE = /^[a-zA-Z0-9_]{3,30}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const { username, email, password, college_id } = await req.json();

    const cleanUsername = String(username ?? '').trim();
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    const cleanPassword = String(password ?? '');

    if (!USERNAME_RE.test(cleanUsername)) {
      return json({ error: 'Username must be 3-30 characters using letters, numbers or underscores.' }, 400);
    }
    if (!EMAIL_RE.test(cleanEmail)) {
      return json({ error: 'Please enter a valid email address.' }, 400);
    }
    if (cleanPassword.length < 8) {
      return json({ error: 'Password must be at least 8 characters.' }, 400);
    }
    if (!college_id) {
      return json({ error: 'Please select your college or university.' }, 400);
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const { data: college } = await admin
      .from('colleges')
      .select('id, is_active')
      .eq('id', college_id)
      .maybeSingle();

    if (!college || !college.is_active) {
      return json({ error: 'The selected institution is not available for registration.' }, 400);
    }

    const { data: existingUsername } = await admin
      .from('profiles')
      .select('id')
      .ilike('username', cleanUsername)
      .maybeSingle();
    if (existingUsername) {
      return json({ error: 'That username is already taken. Please choose another.' }, 409);
    }

    const { data: existingEmail } = await admin
      .from('profiles')
      .select('id')
      .ilike('email', cleanEmail)
      .maybeSingle();
    if (existingEmail) {
      return json({ error: 'An account with that email already exists.' }, 409);
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: cleanEmail,
      password: cleanPassword,
      email_confirm: true,
      user_metadata: { username: cleanUsername, college_id },
    });

    if (createError || !created.user) {
      return json({ error: createError?.message ?? 'Could not create the account.' }, 400);
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    const { error: codeError } = await admin
      .from('email_verifications')
      .upsert({ user_id: created.user.id, code, expires_at: expiresAt }, { onConflict: 'user_id' });

    if (codeError) {
      return json({ error: 'Account created but the verification code could not be issued.' }, 500);
    }

    const emailSent = await sendVerificationEmail(cleanEmail, code);

    return json({
      success: true,
      user_id: created.user.id,
      email: cleanEmail,
      expires_at: expiresAt,
      email_sent: emailSent,
      message: emailSent
        ? 'Email delivery is configured and the verification email was sent.'
        : 'Email delivery is not configured or failed.',
    });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
