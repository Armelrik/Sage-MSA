import { Platform } from "react-native";
import * as Notifications from "expo-notifications";
import type { EventCard } from "./types";
import { formatTime } from "./format";

// Rappels locaux des programmes auxquels on est inscrit : la veille à 19 h et
// une heure avant le début. Ils fonctionnent même sans connexion ni push.
const PREFIX = "programme:";

async function allowed(ask: boolean) {
  if (Platform.OS === "web") return false;
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted" && ask) status = (await Notifications.requestPermissionsAsync()).status;
  return status === "granted";
}

export async function cancelEventReminders(eventId: string) {
  if (Platform.OS === "web") return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.identifier.startsWith(PREFIX + eventId)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

/** Programme les rappels d'un programme (demande l'autorisation si besoin). Renvoie false si refusé. */
export async function scheduleEventReminders(e: Pick<EventCard, "id" | "slug" | "name" | "startsAt" | "venue" | "city">, ask = true): Promise<boolean> {
  if (!(await allowed(ask))) return false;
  await cancelEventReminders(e.id);
  const start = new Date(e.startsAt);
  const eve = new Date(start); eve.setDate(eve.getDate() - 1); eve.setHours(19, 0, 0, 0);
  const hour = new Date(start.getTime() - 3600_000);
  const place = [e.venue, e.city].filter(Boolean).join(", ");
  const data = { url: `/programmes/${e.slug}` };
  const jobs: [string, Date, string, string][] = [
    ["veille", eve, `Demain : ${e.name}`, `À ${formatTime(e.startsAt)}${place ? ` · ${place}` : ""}. On vous attend !`],
    ["heure", hour, `Dans une heure : ${e.name}`, place ? `Rendez-vous à ${place}.` : "Ça commence bientôt."],
  ];
  for (const [k, when, title, body] of jobs) {
    if (when.getTime() <= Date.now() + 60_000) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: `${PREFIX}${e.id}:${k}`,
      content: { title, body, data },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
    });
  }
  return true;
}

/** Remet les rappels en phase avec les inscriptions du compte (au démarrage). */
export async function syncEventReminders(events: EventCard[]) {
  if (!(await allowed(false))) return;
  const ids = new Set(events.map((e) => e.id));
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter((n) => n.identifier.startsWith(PREFIX) && !ids.has(n.identifier.slice(PREFIX.length).split(":")[0]))
    .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
  for (const e of events) await scheduleEventReminders(e, false);
}
