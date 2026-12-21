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

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const { action, email, code, password } = await req.json();
    const cleanEmail = String(email ?? '').trim().toLowerCase();
    if (!cleanEmail) return json({ error: 'Email is required.' }, 400);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const { data: profile } = await admin
      .from('profiles')
      .select('id')
      .ilike('email', cleanEmail)
      .maybeSingle();

    if (!profile) return json({ error: 'No account found for that email address.' }, 404);

    if (action === 'request') {
      const newCode = String(Math.floor(100000 + Math.random() * 900000));
      const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
      await admin.from('password_reset_codes').insert({
        email: cleanEmail,
        code: newCode,
        expires_at: expiresAt,
      });
      return json({ success: true, reset_code: newCode, expires_at: expiresAt });
    }

    if (action === 'confirm') {
      const cleanCode = String(code ?? '').trim();
      const cleanPassword = String(password ?? '');
      if (!/^\d{6}$/.test(cleanCode)) return json({ error: 'Enter the 6-digit reset code.' }, 400);
      if (cleanPassword.length < 8) return json({ error: 'Password must be at least 8 characters.' }, 400);

      const { data: record } = await admin
        .from('password_reset_codes')
        .select('id, code, expires_at, used')
        .ilike('email', cleanEmail)
        .eq('used', false)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!record) return json({ error: 'No active reset code. Request a new one.' }, 400);
      if (new Date(record.expires_at).getTime() < Date.now()) {
        return json({ error: 'That code has expired. Request a new one.' }, 400);
      }
      if (record.code !== cleanCode) return json({ error: 'Incorrect reset code.' }, 400);

      const { error: updateError } = await admin.auth.admin.updateUserById(profile.id, {
        password: cleanPassword,
      });
      if (updateError) return json({ error: updateError.message }, 500);

      await admin.from('password_reset_codes').update({ used: true }).eq('id', record.id);
      return json({ success: true, reset: true });
    }

    return json({ error: 'Unknown action.' }, 400);
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
