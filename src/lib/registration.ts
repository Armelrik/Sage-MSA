import type { MsaEvent } from "@/lib/types";

/** Inscriptions possibles : ouvertes, programme ni terminé ni annulé, places restantes. */
export function isRegistrationOpen(e: MsaEvent, now = Date.now()) {
  return Boolean(e.registrationOpen) && !["termine", "annule"].includes(e.status)
    && new Date(e.endsAt ?? e.startsAt).getTime() >= now
    && (!e.capacity || (e.seatsTaken ?? 0) < e.capacity);
}
