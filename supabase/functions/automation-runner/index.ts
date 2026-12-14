// Supabase Edge Function: automation-runner
// Server-side automation worker using SUPABASE_SERVICE_ROLE_KEY (never exposed to frontend)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization') ?? '';

    // 1. Verify caller identity using their JWT
    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await userClient.auth.getUser();

    if (authErr || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // 2. Verify active admin profile using service-role client
    const adminClient = createClient(supabaseUrl, serviceRoleKey);
    const { data: adminProfile } = await adminClient
      .from('admin_profiles')
      .select('id, is_super_admin, account_status')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!adminProfile || adminProfile.account_status !== 'active') {
      return new Response(JSON.stringify({ error: 'Forbidden: Active admin required' }), {
        status: 403,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await req.json();
    const { action, executionId, targetUserId } = body as {
      action: 'execute' | 'revoke_user_sessions';
      executionId?: string;
      targetUserId?: string;
    };

    if (action === 'revoke_user_sessions') {
      if (!adminProfile.is_super_admin || !targetUserId) {
        return new Response(JSON.stringify({ error: 'Super Admin required' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      await adminClient.auth.admin.signOut(targetUserId, 'global');
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (action === 'execute' && executionId) {
      const { data, error } = await userClient.rpc('run_approved_execution', {
        p_execution_id: executionId,
      });
      if (error) {
        return new Response(JSON.stringify({ ok: false, error: error.message }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      return new Response(JSON.stringify(data), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    return new Response(JSON.stringify({ error: 'Invalid action' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
