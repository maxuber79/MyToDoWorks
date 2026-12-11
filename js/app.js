import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm";
import { SUPABASE_URL, SUPABASE_ANON_KEY, VAPID_PUBLIC_KEY } from "./config.js";

const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = (id) => document.getElementById(id);

let tasks = [];
let doneTasks = [];
let filter = "today";
let editingId = null;

const REC = { none: "", daily: "Cada día", weekly: "Cada semana", yearly: "Cada año", weekdays: "Lun a vie", custom: "Días elegidos" };
const DAY_NAMES = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const DAY = 86_400_000;

// Días de la semana (0 = domingo) en que cae una tarea según su repetición
function allowedDays(rec, days) {
  if (rec === "weekdays") return [1, 2, 3, 4, 5];
  if (rec === "custom") return days ?? [];
  return [0, 1, 2, 3, 4, 5, 6];
}
function recLabel(t) {
  if (t.recurrence === "custom") return [...(t.recur_days ?? [])].sort().map((d) => DAY_NAMES[d]).join(", ") || REC.custom;
  return REC[t.recurrence];
}

// ---------- utilidades ----------
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text; // textContent evita inyección HTML
  return e;
}
const icon = (name) => el("i", `bi bi-${name}`);

function startOfDay(d) { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; }

// Siguiente vencimiento (hora local, respeta cambios de horario).
// Para repeticiones diarias/por días avanza hasta una fecha futura válida.
function nextDue(iso, rec, days) {
  const d = new Date(iso);
  if (rec === "weekly") d.setDate(d.getDate() + 7);
  else if (rec === "yearly") d.setFullYear(d.getFullYear() + 1);
  else {
    const ok = allowedDays(rec, days);
    if (!ok.length) return d.toISOString();
    do d.setDate(d.getDate() + 1); while (!ok.includes(d.getDay()) || d.getTime() <= Date.now());
  }
  return d.toISOString();
}

// Si la fecha inicial cae en un día no permitido, pasa al siguiente válido
function alignDue(iso, rec, days) {
  if (rec !== "weekdays" && rec !== "custom") return iso;
  const ok = allowedDays(rec, days);
  const d = new Date(iso);
  if (!ok.length) return iso;
  while (!ok.includes(d.getDay())) d.setDate(d.getDate() + 1);
  return d.toISOString();
}

function toLocalInput(iso) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

function fmtTime(d) { return d.toLocaleTimeString("es-CL", { hour: "2-digit", minute: "2-digit" }); }

function dayLabel(d) {
  const diff = Math.round((startOfDay(d) - startOfDay(new Date())) / DAY);
  if (diff === 0) return "Hoy";
  if (diff === 1) return "Mañana";
  return d.toLocaleDateString("es-CL", { weekday: "long", day: "numeric", month: "long" });
}

function remindText(mins) {
  const m = (mins && mins[0]) ?? 0;
  if (!m) return "Al vencer";
  if (m < 60) return `${m} min antes`;
  if (m < 1440) return `${m / 60} h antes`;
  return `${m / 1440} d antes`;
}

let toastTimer;
function toast(msg) {
  const t = $("toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

// ---------- datos ----------
async function load() {
  const [p, d] = await Promise.all([
    sb.from("tasks").select("*").eq("done", false).order("due_at").limit(500),
    sb.from("tasks").select("*").eq("done", true).order("completed_at", { ascending: false, nullsFirst: false }).limit(100),
  ]);
  if (p.error) return toast(p.error.message);
  tasks = p.data;
  doneTasks = d.error ? [] : d.data;
  render();
}

function render() {
  const now = new Date();
  const today0 = startOfDay(now);
  const tomorrow0 = new Date(today0); tomorrow0.setDate(tomorrow0.getDate() + 1);
  const weekEnd = new Date(today0); weekEnd.setDate(weekEnd.getDate() + 7);
  const late = tasks.filter((t) => new Date(t.due_at) < today0);

  $("sLate").textContent = late.length;
  $("sToday").textContent = tasks.filter((t) => { const d = new Date(t.due_at); return d >= today0 && d < new Date(today0.getTime() + DAY); }).length;
  $("sWeek").textContent = tasks.filter((t) => { const d = new Date(t.due_at); return d >= tomorrow0 && d < weekEnd; }).length;

  if (filter === "done") return renderDone();

  // Cada pestaña muestra su propio tramo (sin repetir las otras); las atrasadas van siempre arriba
  const yearEnd = new Date(today0); yearEnd.setFullYear(today0.getFullYear() + 1);
  const range = {
    today: [today0, tomorrow0],
    week: [tomorrow0, weekEnd],
    year: [weekEnd, yearEnd],
    all: [today0, new Date(8.64e15)],
  }[filter];
  const visible = tasks.filter((t) => {
    const d = new Date(t.due_at);
    return d < today0 || (d >= range[0] && d < range[1]);
  });

  const list = $("list");
  list.replaceChildren();
  if (!visible.length) {
    const e = el("div", "empty");
    e.append(icon("check2-circle"), el("div", null, "Nada pendiente. ¡Buen trabajo!"));
    list.append(e);
    return;
  }

  // Agrupar: atrasadas primero, luego por día
  const groups = new Map();
  for (const t of visible) {
    const d = new Date(t.due_at);
    const key = d < today0 ? "Atrasadas" : dayLabel(d);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(t);
  }
  for (const [name, items] of groups) {
    const gt = el("div", "group-title" + (name === "Atrasadas" ? " overdue" : name === "Hoy" ? " today" : ""));
    gt.append(icon(name === "Atrasadas" ? "exclamation-triangle" : "calendar-event"), document.createTextNode(name));
    list.append(gt);
    items.forEach((t) => list.append(card(t, now)));
  }
}

function card(t, now) {
  const due = new Date(t.due_at);
  const isLate = due < now;
  // Estado de la tarjeta: alert (vencida), warning (vence en <24 h), info (más adelante)
  const status = isLate ? "alert" : due - now <= DAY ? "warning" : "info";
  const row = el("article", `task s-${status}`);

  const check = el("button", "check");
  check.title = "Completar";
  check.append(icon("check-lg"));
  check.onclick = () => complete(t, row);

  const body = el("div", "task-body");
  body.append(el("div", "task-title", t.title));
  if (t.notes) body.append(el("div", "task-notes", t.notes));
  const meta = el("div", "meta");
  const when = el("span", isLate ? "late" : "");
  when.append(icon("clock"), document.createTextNode(`${fmtTime(due)}${isLate ? " · vencida" : ""}`));
  meta.append(when);
  if (t.recurrence !== "none") { const r = el("span", "rec"); r.append(icon("arrow-repeat"), document.createTextNode(recLabel(t))); meta.append(r); }
  const pr = el("span", `prio p${t.priority}`); pr.append(icon("flag-fill"), document.createTextNode({ 1: "Alta", 2: "Media", 3: "Baja" }[t.priority])); meta.append(pr);
  const b = el("span", "bell"); b.append(icon("bell"), document.createTextNode(remindText(t.remind_before_min))); meta.append(b);
  body.append(meta);
  body.onclick = () => openForm(t);

  const actions = el("div", "actions");
  const edit = el("button", "btn icon-btn"); edit.title = "Editar"; edit.append(icon("pencil")); edit.onclick = () => openForm(t);
  const del = el("button", "btn icon-btn danger"); del.title = "Eliminar"; del.append(icon("trash3"));
  del.onclick = () => remove(t);
  actions.append(edit, del);

  row.append(check, body, actions);
  return row;
}

async function complete(t, row) {
  row.classList.remove("s-alert", "s-warning", "s-info");
  row.classList.add("s-success", "leaving");
  const patch = t.recurrence === "none"
    ? { done: true, completed_at: new Date().toISOString() }
    : { due_at: nextDue(t.due_at, t.recurrence, t.recur_days), last_notified_at: null };
  const { error } = await sb.from("tasks").update(patch).eq("id", t.id);
  if (error) { row.classList.remove("leaving"); return toast(error.message); }
  toast(t.recurrence === "none" ? "Tarea completada" : "Completada · reprogramada");
  setTimeout(load, 220);
}

// ---------- tareas completadas ----------
function renderDone() {
  const list = $("list");
  list.replaceChildren();
  if (!doneTasks.length) {
    const e = el("div", "empty");
    e.append(icon("inbox"), el("div", null, "Aún no hay tareas completadas."));
    list.append(e);
    return;
  }
  const bar = el("div", "donebar");
  bar.append(el("span", null, `${doneTasks.length} completada${doneTasks.length === 1 ? "" : "s"}`));
  const clear = el("button", "btn");
  clear.append(icon("trash3"), document.createTextNode("Vaciar completadas"));
  clear.onclick = clearDone;
  bar.append(clear);
  list.append(bar);
  doneTasks.forEach((t) => list.append(doneCard(t)));
}

function doneCard(t) {
  const row = el("article", "task s-success done");
  const check = el("button", "check checked");
  check.title = "Volver a pendiente";
  check.append(icon("check-lg"));
  check.onclick = () => restore(t);

  const body = el("div", "task-body");
  body.append(el("div", "task-title", t.title));
  if (t.notes) body.append(el("div", "task-notes", t.notes));
  const meta = el("div", "meta");
  const when = el("span", "ok");
  const at = t.completed_at
    ? new Date(t.completed_at).toLocaleString("es-CL", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })
    : "";
  when.append(icon("check2-circle"), document.createTextNode(`Completada ${at}`.trim()));
  meta.append(when);
  body.append(meta);

  const actions = el("div", "actions");
  const undo = el("button", "btn icon-btn"); undo.title = "Volver a pendiente"; undo.append(icon("arrow-counterclockwise")); undo.onclick = () => restore(t);
  const del = el("button", "btn icon-btn danger"); del.title = "Eliminar definitivamente"; del.append(icon("trash3")); del.onclick = () => remove(t);
  actions.append(undo, del);

  row.append(check, body, actions);
  return row;
}

async function restore(t) {
  // last_notified_at = ahora: no reenvía avisos de momentos que ya pasaron
  const { error } = await sb.from("tasks")
    .update({ done: false, completed_at: null, last_notified_at: new Date().toISOString() })
    .eq("id", t.id);
  if (error) return toast(error.message);
  toast("Tarea restaurada");
  load();
}

async function clearDone() {
  if (!confirm(`¿Eliminar definitivamente las ${doneTasks.length} tareas completadas? No se puede deshacer.`)) return;
  const { error } = await sb.from("tasks").delete().eq("done", true);
  if (error) return toast(error.message);
  toast("Completadas eliminadas");
  load();
}

async function remove(t) {
  if (!confirm(`¿Eliminar «${t.title}»?`)) return;
  const { error } = await sb.from("tasks").delete().eq("id", t.id);
  if (error) return toast(error.message);
  toast("Tarea eliminada");
  load();
}

// ---------- formulario ----------
function openForm(t) {
  editingId = t?.id ?? null;
  $("dlgTitle").textContent = t ? "Editar tarea" : "Nueva tarea";
  $("title").value = t?.title ?? "";
  $("notes").value = t?.notes ?? "";
  $("recurrence").value = t?.recurrence ?? "none";
  document.querySelectorAll("#daysRow input").forEach((c) => { c.checked = (t?.recur_days ?? []).includes(+c.value); });
  syncDays();
  $("priority").value = t?.priority ?? 2;
  $("remind").value = String((t?.remind_before_min ?? [60])[0] ?? 60);
  if (t) {
    $("due").value = toLocalInput(t.due_at);
  } else {
    const d = new Date(Date.now() + 3_600_000); d.setMinutes(0, 0, 0);
    $("due").value = toLocalInput(d);
  }
  $("dlg").showModal();
  $("title").focus();
}

$("newBtn").onclick = () => openForm(null);
$("dlgClose").onclick = $("cancel").onclick = () => $("dlg").close();

function syncDays() { $("daysRow").hidden = $("recurrence").value !== "custom"; }
$("recurrence").onchange = syncDays;

$("taskForm").onsubmit = async (e) => {
  e.preventDefault();
  const rec = $("recurrence").value;
  const days = rec === "custom" ? [...document.querySelectorAll("#daysRow input:checked")].map((c) => +c.value) : [];
  if (rec === "custom" && !days.length) return toast("Elige al menos un día");
  const row = {
    title: $("title").value.trim(),
    notes: $("notes").value.trim() || null,
    due_at: alignDue(new Date($("due").value).toISOString(), rec, days),
    recurrence: rec,
    recur_days: days,
    priority: +$("priority").value,
    remind_before_min: [+$("remind").value],
    last_notified_at: null, // si cambia la fecha, vuelve a avisar
  };
  const q = editingId ? sb.from("tasks").update(row).eq("id", editingId) : sb.from("tasks").insert(row);
  const { error } = await q;
  if (error) return toast(error.message);
  $("dlg").close();
  toast(editingId ? "Cambios guardados" : "Tarea creada");
  load();
};

// ---------- filtros ----------
$("filters").onclick = (e) => {
  const btn = e.target.closest("button[data-f]");
  if (!btn) return;
  filter = btn.dataset.f;
  document.querySelectorAll("#filters button").forEach((b) => b.classList.toggle("active", b === btn));
  render();
};

// ---------- tamaño de texto e iconos ----------
const SIZES = [0.9, 1, 1.15, 1.3, 1.5];
const SIZE_NAMES = ["Pequeño", "Normal", "Grande", "Muy grande", "Extra grande"];
let sizeIdx = 1;
try {
  const s = localStorage.getItem("mtdw-size");
  sizeIdx = s !== null ? +s : matchMedia("(max-width: 600px)").matches ? 2 : 1;
} catch {}
function applySize(i, announce) {
  sizeIdx = Math.max(0, Math.min(SIZES.length - 1, i));
  document.documentElement.style.setProperty("--ui", SIZES[sizeIdx]);
  $("sizeDown").disabled = sizeIdx === 0;
  $("sizeUp").disabled = sizeIdx === SIZES.length - 1;
  $("sizeLabel").textContent = SIZE_NAMES[sizeIdx];
  if (announce) {
    try { localStorage.setItem("mtdw-size", sizeIdx); } catch {}
    toast("Tamaño: " + SIZE_NAMES[sizeIdx]);
  }
}
$("sizeDown").onclick = () => applySize(sizeIdx - 1, true);
$("sizeUp").onclick = () => applySize(sizeIdx + 1, true);
applySize(sizeIdx, false);

// ---------- tema ----------
const THEME_COLOR = { monokai: "#272822", amber: "#1c1814", light: "#f1f5f9" };
function applyTheme(theme, save) {
  document.documentElement.dataset.theme = theme;
  document.querySelectorAll(".theme-btn").forEach((b) => {
    const on = b.dataset.theme === theme;
    b.classList.toggle("is-active", on);
    b.setAttribute("aria-checked", on);
  });
  document.querySelector('meta[name="theme-color"]').content = THEME_COLOR[theme];
  if (save) { try { localStorage.setItem("mtdw-theme", theme); } catch {} }
}
document.querySelectorAll(".theme-btn").forEach((b) => (b.onclick = () => applyTheme(b.dataset.theme, true)));
applyTheme(document.documentElement.dataset.theme, false);

// ---------- notificaciones push ----------
const pushSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
const b64ToBytes = (s) => Uint8Array.from(atob((s + "=".repeat((4 - (s.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

async function currentSub() {
  if (!pushSupported) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}
async function refreshPushBtn() {
  const sub = await currentSub();
  const on = !!sub && Notification.permission === "granted";
  const b = $("pushBtn");
  b.querySelector("i").className = on ? "bi bi-bell-fill" : "bi bi-bell";
  $("pushLabel").textContent = on ? "Avisos activados (tocar para desactivar)" : "Activar avisos";
  b.classList.toggle("on", on);
}
async function togglePush() {
  if (!pushSupported) {
    return toast("En iPhone: Compartir → Agregar a pantalla de inicio, y abre la app desde su icono.");
  }
  try {
    const existing = await currentSub();
    if (existing) {
      await sb.from("push_subscriptions").delete().eq("endpoint", existing.endpoint);
      await existing.unsubscribe();
      toast("Avisos desactivados en este dispositivo");
    } else {
      if ((await Notification.requestPermission()) !== "granted") return toast("Permiso de notificaciones denegado");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(VAPID_PUBLIC_KEY) });
      const { data: { user } } = await sb.auth.getUser();
      const { error } = await sb.from("push_subscriptions").upsert(
        { user_id: user.id, subscription: sub.toJSON() },
        { onConflict: "user_id,endpoint", ignoreDuplicates: true }
      );
      if (error) throw error;
      toast("Avisos activados en este dispositivo");
    }
  } catch (err) {
    toast("No se pudo cambiar: " + (err.message || err));
  }
  refreshPushBtn();
}
$("pushBtn").onclick = togglePush;
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").then(refreshPushBtn).catch(() => {});

// ---------- sesión ----------
function setGreeting(user) {
  const name = (user?.user_metadata?.name || "").trim();
  $("helloTitle").textContent = name ? `Hola, ${name}` : "Hola";
  $("nameInput").value = name;
  $("userEmail").textContent = user?.email ?? "";
}

function show(session) {
  $("login").classList.toggle("hidden", !!session);
  $("app").classList.toggle("hidden", !session);
  if (session) {
    setGreeting(session.user);
    load();
    // El nombre pudo cambiarse desde otro dispositivo: se pide fresco al servidor
    sb.auth.getUser().then(({ data }) => data?.user && setGreeting(data.user));
  }
}

$("loginForm").onsubmit = async (e) => {
  e.preventDefault();
  const { error } = await sb.auth.signInWithPassword({ email: $("email").value, password: $("password").value });
  const m = $("loginMsg");
  m.className = "msg";
  m.textContent = error ? error.message : "";
};
$("signup").onclick = async () => {
  const { error } = await sb.auth.signUp({
    email: $("email").value,
    password: $("password").value,
    options: { data: { name: $("signupName").value.trim() } },
  });
  const m = $("loginMsg");
  m.className = "msg" + (error ? "" : " ok");
  m.textContent = error ? error.message : "Revisa tu correo para confirmar la cuenta.";
};
$("logout").onclick = async () => { $("settings").close(); await sb.auth.signOut(); };

// ---------- recuperar y cambiar contraseña ----------
$("forgot").onclick = async () => {
  const m = $("loginMsg");
  const email = $("email").value.trim();
  if (!email) { m.className = "msg"; m.textContent = "Escribe tu correo arriba y vuelve a pulsar el enlace."; return; }
  const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + location.pathname });
  m.className = "msg" + (error ? "" : " ok");
  m.textContent = error ? error.message : "Si el correo existe, te enviamos un enlace para crear una nueva contraseña.";
};

function openPwDialog() {
  $("pwForm").reset();
  $("pwMsg").textContent = "";
  $("pwDlg").showModal();
  $("newPw").focus();
}
$("changePw").onclick = () => { $("settings").close(); openPwDialog(); };
$("pwClose").onclick = $("pwCancel").onclick = () => $("pwDlg").close();
$("pwForm").onsubmit = async (e) => {
  e.preventDefault();
  const m = $("pwMsg");
  if ($("newPw").value !== $("newPw2").value) { m.className = "msg"; m.textContent = "Las contraseñas no coinciden."; return; }
  const { error } = await sb.auth.updateUser({ password: $("newPw").value });
  if (error) { m.className = "msg"; m.textContent = error.message; return; }
  $("pwDlg").close();
  toast("Contraseña actualizada");
};

// ---------- respaldo ----------
async function exportTasks() {
  const { data, error } = await sb.from("tasks").select("*").order("due_at").limit(5000);
  if (error) return toast(error.message);
  const payload = { exported_at: new Date().toISOString(), count: data.length, tasks: data };
  const name = `mytodoworks-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify(payload, null, 2)], name, { type: "application/json" });
  // En el teléfono se abre la hoja de compartir (Guardar en Archivos, AirDrop, etc.)
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return toast("Respaldo listo"); }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast(`Respaldo descargado (${data.length} tareas)`);
}
$("exportBtn").onclick = exportTasks;

// ---------- ajustes ----------
$("settingsBtn").onclick = () => { refreshPushBtn(); $("settings").showModal(); };
$("settingsClose").onclick = () => $("settings").close();
$("settings").addEventListener("click", (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); });
$("nameForm").onsubmit = async (e) => {
  e.preventDefault();
  const { data, error } = await sb.auth.updateUser({ data: { name: $("nameInput").value.trim() } });
  if (error) return toast(error.message);
  setGreeting(data.user);
  toast("Nombre guardado");
};

sb.auth.onAuthStateChange((event, session) => {
  show(session);
  // El enlace del correo de recuperación abre la app con una sesión temporal
  if (event === "PASSWORD_RECOVERY") openPwDialog();
});
sb.auth.getSession().then(({ data }) => show(data.session));

// Refresco automático: cada minuto y al volver a la pestaña
setInterval(() => { if (!$("app").classList.contains("hidden") && !$("dlg").open && !$("settings").open) load(); }, 60_000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("app").classList.contains("hidden")) load();
});
