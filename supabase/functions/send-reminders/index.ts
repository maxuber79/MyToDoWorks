// Revisa tareas pendientes y envía recordatorios por correo (Resend).
// Lo invoca pg_cron cada minuto con la cabecera x-cron-secret.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const sb = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);
const RESEND_KEY = Deno.env.get("RESEND_API_KEY")!;
const CRON_SECRET = Deno.env.get("CRON_SECRET")!;
const FROM = Deno.env.get("MAIL_FROM") ?? "MyToDoWorks <onboarding@resend.dev>";
const DAY = 86_400_000;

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

    const { data: u } = await sb.auth.admin.getUserById(t.user_id);
    const to = u?.user?.email;
    if (!to) continue;

    const mins = Math.round((due - now) / 60_000);
    const when = mins > 0 ? `vence en ${mins >= 60 ? Math.round(mins / 60) + " h" : mins + " min"}` : "ya venció";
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
    if (res.ok) {
      await sb.from("tasks").update({ last_notified_at: new Date(now).toISOString() }).eq("id", t.id);
      sent++;
    } else {
      console.error("Resend error", res.status, await res.text());
    }
  }
  return Response.json({ checked: tasks?.length ?? 0, sent });
});
