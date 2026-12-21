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
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace('Bearer ', '');
    if (!token) return json({ error: 'Missing authorization token.' }, 401);

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
      { auth: { autoRefreshToken: false, persistSession: false } },
    );

    const { data: caller, error: callerError } = await admin.auth.getUser(token);
    if (callerError || !caller.user) return json({ error: 'Invalid session.' }, 401);

    const { data: callerProfile } = await admin
      .from('profiles')
      .select('role, username')
      .eq('id', caller.user.id)
      .maybeSingle();

    if (!callerProfile || callerProfile.role !== 'owner') {
      return json({ error: 'Only the platform owner can delete accounts.' }, 403);
    }

    const { user_id, username } = await req.json();
    if (!user_id) return json({ error: 'user_id is required.' }, 400);
    if (user_id === caller.user.id) return json({ error: 'The owner account cannot be deleted.' }, 400);

    const { error: deleteError } = await admin.auth.admin.deleteUser(user_id);
    if (deleteError) return json({ error: deleteError.message }, 500);

    await admin.from('activity_logs').insert({
      actor_id: caller.user.id,
      actor_name: callerProfile.username ?? 'Owner',
      action: 'user_deleted',
      target_type: 'user',
      target_id: user_id,
      details: `Deleted account @${username ?? user_id}`,
    });

    return json({ success: true });
  } catch (err) {
    return json({ error: err instanceof Error ? err.message : 'Unexpected error' }, 500);
  }
});
