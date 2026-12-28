import { radioNow } from "@/lib/radio-server";
import { RadioLive } from "@/components/RadioLive";

export const metadata = { title: "Radio MSA", description: "La webradio de la Maison de Sagesse et d'Adoration : prédications, louange et enseignements, en continu." };
export const dynamic = "force-dynamic";

export default async function RadioPage() {
  const r = await radioNow().catch(() => null);
  return <RadioLive initial={r} />;
}
