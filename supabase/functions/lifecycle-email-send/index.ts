// lifecycle-email-send — pkg/winback-email
//
// Sends the automated win-back email to churned, CONSENTED families and logs
// every send to email_logs. Candidate set comes from winback_email_candidates()
// (migration 066); email addresses are resolved per row from auth.users.
//
// SAFETY — DRY-RUN BY DEFAULT. A bare invocation (or ?dry=1) returns the
// candidate list and renders nothing to Resend. You must pass ?send=1 to
// actually send. This matches the SPEC's "dry-run first, then arm" (Phase 3):
// Adi reviews the dry-run list before the first real send.
//
// Hard gates (all re-checked here / in the candidate fn):
//   - marketing_consent = true (the candidate fn enforces it).
//   - one 'lc_winback' per profile ever (email_logs_lifecycle_once unique index
//     + the candidate fn's NOT EXISTS).
//   - 72h global lifecycle cool-down (candidate fn).
//
// Unsubscribe: every email carries the one-click link the email-unsubscribe fn
// verifies — sig = hex(HMAC-SHA256(SERVICE_ROLE_KEY, "unsub:"+profile_id)) — plus
// List-Unsubscribe / List-Unsubscribe-Post headers (RFC 8058).
//
// NOT DEPLOYED / NOT SCHEDULED yet. Arming (Adi): set RESEND_API_KEY secret,
// deploy this function, invoke once with ?dry=1 to review, then ?send=1, then
// schedule the daily cron. Copy below is DRAFT — humanizer + Gemini + Adi first.

import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";

const FROM = "BUFF <hello@send.buffadhd.com>";
const REPLY_TO = "adi@buffadhd.com";
const TEMPLATE_KEY = "lc_winback"; // lc_ prefix → covered by email_logs_lifecycle_once
const RESEND_ENDPOINT = "https://api.resend.com/emails";

type Lang = "he" | "en";

interface Candidate {
  profile_id: string;
  user_id: string;
  parent_name: string | null;
  child_name: string | null;
  language: string | null;
  completions: number;
  task_1: string | null;
  task_2: string | null;
  task_3: string | null;
}

// ─── Unsubscribe token (must match email-unsubscribe/index.ts) ───────────
async function unsubSig(profileId: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(SERVICE_ROLE_KEY),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const mac = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(`unsub:${profileId}`),
  );
  return Array.from(new Uint8Array(mac))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function unsubscribeUrl(profileId: string): Promise<string> {
  const sig = await unsubSig(profileId);
  return `${SUPABASE_URL}/functions/v1/email-unsubscribe?pid=${profileId}&sig=${sig}`;
}

// ─── DRAFT copy (Adi + humanizer + Gemini before arming) ─────────────────
// Welcome-Back voice: founder-personal, kid's real data up front, zero
// pressure, no guilt. Parent is a participant. No "subscription" wording.
function renderEmail(c: Candidate, lang: Lang, unsubUrl: string): { subject: string; html: string } {
  const parent = (c.parent_name ?? "").trim();
  const child = (c.child_name ?? "").trim();
  const n = c.completions;

  if (lang === "he") {
    const subject = `${child} כבר התחיל/ה ב-BUFF — והכל שמור`;
    const body = `
      <p>היי ${esc(parent)},</p>
      <p>עדי מ-BUFF כאן. לפני כמה שבועות ${esc(child)} השלים/ה ${n} משימות אצלנו — התחלה אמיתית, וממש לא מובנת מאליה.</p>
      <p>ראיתי שנהיה שקט, וזה לגמרי בסדר. החיים קורים, והקצב חוזר כשהוא חוזר. הכל שמור בדיוק איפה ש${esc(child)} השאיר/ה — משימה אחת קטנה היום מספיקה כדי להחזיר את התנופה.</p>
      <p>ואם משהו לא התאים — טכני או אחר — פשוט תשיבו למייל הזה. אני קוראת הכל.</p>
      <p>עדי</p>`;
    return { subject, html: wrapHtml("he", body, unsubUrl) };
  }

  const subject = `${child} made a real start on BUFF — and it's all still there`;
  const body = `
    <p>Hi ${esc(parent)},</p>
    <p>It's Adi from BUFF. A few weeks ago ${esc(child)} finished ${n} tasks with us — a real start, and not a small thing.</p>
    <p>It's been quiet since, and that's completely okay. Life happens, and the rhythm comes back when it comes back. Everything's saved exactly where ${esc(child)} left it — one small task today is enough to pick the momentum back up.</p>
    <p>And if something didn't fit — technical or otherwise — just reply to this email. I read every one.</p>
    <p>Adi</p>`;
  return { subject, html: wrapHtml("en", body, unsubUrl) };
}

function esc(s: string): string {
  return s.replace(/[&<>"]/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch] as string));
}

function wrapHtml(lang: Lang, body: string, unsubUrl: string): string {
  const dir = lang === "he" ? "rtl" : "ltr";
  const footer = lang === "he"
    ? `BUFF — buffadhd.com<br>קיבלת את המייל הזה כי אישרת קבלת עדכונים ב-BUFF.<br><a href="${unsubUrl}">להסרה מרשימת התפוצה בלחיצה אחת</a>`
    : `BUFF — buffadhd.com<br>You're getting this because you opted in to updates from BUFF.<br><a href="${unsubUrl}">Unsubscribe in one click</a>`;
  return `<!doctype html><html dir="${dir}" lang="${lang}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f7f7fb;font-family:system-ui,Segoe UI,Arial,sans-serif;color:#1a1636">
<div style="max-width:520px;margin:0 auto;padding:28px 22px">
<div style="background:#fff;border-radius:16px;padding:28px 24px;line-height:1.6;font-size:16px">${body}</div>
<div style="color:#8a84a0;font-size:12px;line-height:1.6;text-align:center;margin-top:18px">${footer}</div>
</div></body></html>`;
}

// ─── Resend send ─────────────────────────────────────────────────────────
async function sendViaResend(to: string, subject: string, html: string, unsubUrl: string) {
  const resp = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: FROM,
      to,
      reply_to: REPLY_TO,
      subject,
      html,
      headers: {
        "List-Unsubscribe": `<${unsubUrl}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    }),
  });
  const ok = resp.ok;
  const detail = ok ? "" : await resp.text();
  return { ok, detail };
}

// ─── Handler ─────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json({ error: "server misconfigured" }, 500);
  }
  const url = new URL(req.url);
  const send = url.searchParams.get("send") === "1"; // DRY-RUN unless ?send=1

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const { data: candidates, error } = await supabase.rpc("winback_email_candidates");
  if (error) return json({ error: error.message }, 500);
  const rows = (candidates ?? []) as Candidate[];

  if (send && !RESEND_API_KEY) {
    return json({ error: "RESEND_API_KEY not set — cannot send (dry-run still works)" }, 500);
  }

  const results: Array<Record<string, unknown>> = [];

  for (const c of rows) {
    const lang: Lang = c.language === "en" ? "en" : "he";
    // Resolve the recipient email from auth.users (never stored in profiles).
    const { data: userData } = await supabase.auth.admin.getUserById(c.user_id);
    const email = userData?.user?.email ?? null;
    if (!email) {
      results.push({ profile_id: c.profile_id, skipped: "no_email" });
      continue;
    }

    const unsubUrl = await unsubscribeUrl(c.profile_id);
    const { subject } = renderEmail(c, lang, unsubUrl);

    if (!send) {
      results.push({ profile_id: c.profile_id, email_masked: maskEmail(email), lang, subject, would_send: true });
      continue;
    }

    const { html } = renderEmail(c, lang, unsubUrl);
    const { ok, detail } = await sendViaResend(email, subject, html, unsubUrl);

    await supabase.from("email_logs").insert({
      user_id: c.user_id,
      profile_id: c.profile_id,
      email_to: email,
      template_key: TEMPLATE_KEY,
      language: lang,
      status: ok ? "sent" : "failed",
      error_message: ok ? null : detail.slice(0, 500),
    });

    results.push({ profile_id: c.profile_id, email_masked: maskEmail(email), lang, sent: ok });
  }

  return json({ mode: send ? "send" : "dry-run", candidates: rows.length, results }, 200);
});

function maskEmail(e: string): string {
  const [u, d] = e.split("@");
  if (!d) return "***";
  return `${u.slice(0, 2)}***@${d}`;
}

function json(obj: unknown, status: number): Response {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
