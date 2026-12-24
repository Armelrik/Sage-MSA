import "server-only";
import webpush from "web-push";
import { hasDatabase, withSystem } from "@/lib/db";
import { SITE_URL } from "@/lib/format";
import { meditationOfDay, todayIso } from "@/lib/daily";
import { formatRef } from "@/lib/bible/refs";

// Envoi des notifications push (Web Push / VAPID) et e-mail (Brevo).
// Chaque canal n'est actif que si ses variables d'environnement sont définies.

const webPushReady = () => Boolean(process.env.VAPID_PRIVATE_KEY && process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY);
// Les notifications de l'application mobile passent par le service Expo (aucune clé requise).
const pushReady = () => true;

/** Envoi via le service de notifications Expo (Android et iOS). Renvoie les jetons à supprimer. */
async function sendExpo(tokens: string[], msg: { title: string; body: string; url: string; tag: string }) {
  const res = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: {
      "content-type": "application/json", accept: "application/json",
      ...(process.env.EXPO_ACCESS_TOKEN ? { authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
    },
    body: JSON.stringify(tokens.map((to) => ({ to, title: msg.title, body: msg.body, sound: "default", data: { url: msg.url, tag: msg.tag }, channelId: "default" }))),
  });
  if (!res.ok) throw new Error(`Expo ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const { data } = (await res.json()) as { data: { status: string; details?: { error?: string } }[] };
  return {
    sent: data.filter((t) => t.status === "ok").length,
    gone: tokens.filter((_, i) => data[i]?.details?.error === "DeviceNotRegistered"),
  };
}
export const emailReady = () => Boolean(process.env.BREVO_API_KEY && process.env.EMAIL_FROM);

type Target = { notification_id: string; user_id: string; channel: "push" | "email"; email: string; title: string; body: string; href: string };

async function sendEmail(t: Target) {
  const url = new URL(t.href, SITE_URL).toString();
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": process.env.BREVO_API_KEY!, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { email: process.env.EMAIL_FROM, name: "Sage MSA" },
      to: [{ email: t.email }],
      subject: t.title,
      htmlContent: `<div style="font-family:Arial,sans-serif;color:#17233F;max-width:560px">
        <p style="font-size:18px;font-weight:bold;color:#102F78">${escapeHtml(t.title)}</p>
        <p>${escapeHtml(t.body)}</p>
        <p><a href="${url}" style="background:#102F78;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Ouvrir dans Sage MSA</a></p>
        <p style="font-size:12px;color:#64748b">Vous recevez cet e-mail selon vos préférences. Modifiez-les dans <a href="${SITE_URL}/mon-espace#preferences">Mon espace</a>.</p>
      </div>`,
    }),
  });
  if (!res.ok) throw new Error(`Brevo ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Envoie les notifications en attente (push et e-mail) selon les préférences. */
export async function deliverPending(limit = 300): Promise<{ push: number; email: number; failed: number }> {
  const stats = { push: 0, email: 0, failed: 0 };
  if (!hasDatabase() || (!pushReady() && !emailReady())) return stats;
  if (webPushReady()) {
    const subject = process.env.VAPID_SUBJECT || (SITE_URL.startsWith("https://") ? SITE_URL : "https://sage-msa.vercel.app");
    webpush.setVapidDetails(subject, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
  }
  await withSystem(async (c) => {
    const targets = (await c.query<Target>("select * from delivery_targets($1)", [limit])).rows
      .filter((t) => (t.channel === "push" ? pushReady() : emailReady()));
    for (const t of targets) {
      let status = "envoye";
      let error: string | null = null;
      try {
        if (t.channel === "email") {
          await sendEmail(t);
          stats.email++;
        } else {
          const all = (await c.query("select id, kind, endpoint, keys from user_devices where user_id = $1 and kind in ('web_push','expo')", [t.user_id])).rows;
          const devices = webPushReady() ? all.filter((d) => d.kind === "web_push") : [];
          const expo = all.filter((d) => d.kind === "expo");
          if (!devices.length && !expo.length) { status = "echec"; error = "aucun appareil"; }
          const payload = JSON.stringify({ title: t.title, body: t.body, url: t.href, tag: t.notification_id });
          let sent = 0;
          if (expo.length) {
            try {
              const r = await sendExpo(expo.map((d) => d.endpoint), { title: t.title, body: t.body, url: t.href, tag: t.notification_id });
              sent += r.sent;
              if (r.gone.length) await c.query("delete from user_devices where kind = 'expo' and endpoint = any($1)", [r.gone]);
            } catch (e) {
              error = String((e as Error).message).slice(0, 300);
            }
          }
          for (const d of devices) {
            try {
              await webpush.sendNotification({ endpoint: d.endpoint, keys: d.keys }, payload, { TTL: 86400 });
              sent++;
            } catch (e) {
              const code = (e as { statusCode?: number }).statusCode;
              if (code === 404 || code === 410) await c.query("delete from user_devices where id = $1", [d.id]);
              error = String((e as Error).message).slice(0, 300);
            }
          }
          if ((devices.length || expo.length) && !sent) status = "echec";
          else if (sent) stats.push++;
        }
      } catch (e) {
        status = "echec";
        error = String((e as Error).message).slice(0, 300);
      }
      if (status === "echec") stats.failed++;
      await c.query(
        `insert into notification_deliveries (notification_id, channel, status, attempts, sent_at, error)
         values ($1, $2, $3, 1, case when $3 = 'envoye' then now() end, $4)
         on conflict (notification_id, channel) do nothing`,
        [t.notification_id, t.channel, status, error]);
    }
  });
  return stats;
}

/** Rappels du jour (méditation, mémorisation, plans) puis envoi. */
export async function runDaily() {
  if (!hasDatabase()) return { created: 0, push: 0, email: 0, failed: 0 };
  const m = meditationOfDay();
  const created = await withSystem(async (c) =>
    Number((await c.query("select create_daily_reminders($1::date, $2, $3) as n",
      [todayIso(), "Méditation du jour", `Prenez un moment avec ${formatRef(m)}.`])).rows[0].n));
  const reminders = await withSystem(async (c) =>
    Number((await c.query("select create_event_reminders($1::date) as n", [todayIso()])).rows[0].n));
  // Fichiers privés envoyés mais jamais joints à un témoignage (formulaire abandonné) : supprimés après 7 jours.
  const cleaned = await withSystem(async (c) => (await c.query(
    `delete from media_assets m where m.purpose = 'testimony' and m.created_at < now() - interval '7 days'
       and not exists (select 1 from testimony_media tm where tm.media_id = m.id)`)).rowCount ?? 0);
  return { created, reminders, cleaned, ...(await deliverPending()) };
}
