// Revisa tareas pendientes y envía recordatorios por correo (Resend) y push (Web Push).
// Lo invoca pg_cron cada minuto con la cabecera x-cron-secret.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";
import webpush from "npm:web-push@3.6.7";

const sb = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);
const RESEND_KEY = Deno.env.get("RESEND_API_KEY")!;
const CRON_SECRET = Deno.env.get("CRON_SECRET")!;
const FROM = Deno.env.get("MAIL_FROM") ?? "MyToDoWorks <onboarding@resend.dev>";
const DAY = 86_400_000;

webpush.setVapidDetails(
  Deno.env.get("VAPID_SUBJECT")!,
  Deno.env.get("VAPID_PUBLIC_KEY")!,
  Deno.env.get("VAPID_PRIVATE_KEY")!,
);

async function sendPush(userId: string, payload: unknown): Promise<boolean> {
  const { data: subs } = await sb.from("push_subscriptions").select("id, subscription").eq("user_id", userId);
  let ok = false;
  for (const s of subs ?? []) {
    try {
      await webpush.sendNotification(s.subscription, JSON.stringify(payload), { TTL: 3600, urgency: "high" });
      ok = true;
    } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      console.error("push error", code, (e as Error).message);
      // Suscripción caducada o revocada: se elimina
      if (code === 404 || code === 410) await sb.from("push_subscriptions").delete().eq("id", s.id);
    }
  }
  return ok;
}

Deno.serve(async (req) => {
  if (req.headers.get("x-cron-secret") !== CRON_SECRET) {
    return new Response("forbidden", { status: 403 });
  }
  const now = Date.now();

  // Solo tareas cuyo vencimiento está a menos de 7 días o ya pasó (máx. 1 día atrás)
  const { data: tasks, error } = await sb
    .from("tasks")
    .select("*")
    .eq("done", false)
    .lte("due_at", new Date(now + 7 * DAY).toISOString())
    .gte("due_at", new Date(now - DAY).toISOString());
  if (error) return new Response(error.message, { status: 500 });

  let sent = 0;
  for (const t of tasks ?? []) {
    const due = new Date(t.due_at).getTime();
    const last = t.last_notified_at ? new Date(t.last_notified_at).getTime() : 0;
    // Momentos de aviso: cada "minutos antes" configurado + el vencimiento
    const triggers = [...(t.remind_before_min ?? []), 0].map((m: number) => due - m * 60_000);
    const pending = triggers.some((tr) => tr <= now && tr > last);
    if (!pending) continue;

    const mins = Math.round((due - now) / 60_000);
    const when = mins > 0 ? `vence en ${mins >= 60 ? Math.round(mins / 60) + " h" : mins + " min"}` : "ya venció";
    let delivered = false;

    // Push
    if (await sendPush(t.user_id, { title: `⏰ ${t.title}`, body: when, tag: t.id, url: "./" })) delivered = true;

    // Correo
    const { data: u } = await sb.auth.admin.getUserById(t.user_id);
    const to = u?.user?.email;
    if (to) {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${RESEND_KEY}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          from: FROM,
          to,
          subject: `⏰ ${t.title} (${when})`,
          text: `${t.title}\n${when}\nVence: ${new Date(t.due_at).toLocaleString("es-CL", { timeZone: "America/Santiago" })}\n\n${t.notes ?? ""}`,
        }),
      });
      if (res.ok) delivered = true;
      else console.error("Resend error", res.status, await res.text());
    }

    if (delivered) {
      await sb.from("tasks").update({ last_notified_at: new Date(now).toISOString() }).eq("id", t.id);
      sent++;
    }
  }
  return Response.json({ checked: tasks?.length ?? 0, sent });
});
