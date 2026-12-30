// Edge Function: sync-omnicore (Pull + Commit + ACK)
// Agendar a cada 5 minutos no Supabase (pg_cron / Scheduled Edge Functions) ou invocar via UI.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const OMNICORE_TOKEN = Deno.env.get("OMNICORE_INTEGRATION_TOKEN") ?? "";

Deno.serve(async (req) => {
  if (req.method !== "POST" && req.method !== "GET") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405 });
  }

  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY || !OMNICORE_TOKEN) {
    return new Response(
      JSON.stringify({ status: "not_configured", message: "Variáveis de integração ausentes no servidor." }),
      { status: 503, headers: { "Content-Type": "application/json" } }
    );
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: sources, error: srcErr } = await supabase
    .from("integration_sources")
    .select("id, source_system, connection_id, api_base_url")
    .eq("source_system", "omnicore2")
    .eq("status", "active");

  if (srcErr) {
    return new Response(JSON.stringify({ error: srcErr.message }), { status: 500 });
  }

  const summary = [];
  for (const src of sources ?? []) {
    const base = src.api_base_url.replace(/\/+$/, "");
    let ackIds: string[] = [];
    let failedCount = 0;

    try {
      const resp = await fetch(`${base}/api/v1/integrations/zenith/events?limit=100`, {
        headers: { Authorization: `Bearer ${OMNICORE_TOKEN}` },
      });

      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} ao buscar eventos`);
      }

      const body = await resp.json();
      const events = Array.isArray(body.events) ? body.events : [];

      for (const ev of events) {
        const { error: rpcErr } = await supabase.rpc("rpc_ingest_omnicore_event", {
          p_source_system: "omnicore2",
          p_connection_id: src.connection_id,
          p_event_id: ev.event_id,
          p_external_id: ev.external_id,
          p_version: ev.version,
          p_operation: ev.operation,
          p_tx_type: ev.type ?? null,
          p_amount_cents: ev.amount_cents ?? null,
          p_effective_date: ev.effective_date ?? null,
          p_description: ev.description ?? "",
        });

        if (rpcErr) {
          failedCount++;
          console.error(`Falha ao ingerir evento ${ev.event_id}: ${rpcErr.message}`);
        } else {
          ackIds.push(ev.event_id);
        }
      }

      if (ackIds.length > 0) {
        const ackResp = await fetch(`${base}/api/v1/integrations/zenith/ack`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${OMNICORE_TOKEN}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ event_ids: ackIds }),
        });

        if (!ackResp.ok) {
          throw new Error(`HTTP ${ackResp.status} ao confirmar ACK`);
        }
      }

      summary.push({ connection_id: src.connection_id, acked: ackIds.length, failed: failedCount });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      await supabase
        .from("integration_sources")
        .update({ last_sync_at: new Date().toISOString(), last_sync_status: "error", last_error: message })
        .eq("id", src.id);
      summary.push({ connection_id: src.connection_id, error: message });
    }
  }

  return new Response(JSON.stringify({ ok: true, summary }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
