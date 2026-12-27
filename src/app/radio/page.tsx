import type { Metadata } from "next";
import { ListenButton } from "@/components/AudioPlayer";
export const metadata: Metadata = { title: "Radio MSA", description: "Écoutez les enseignements de Jacques Amessan." };
export const dynamic = "force-dynamic";
export default function RadioPage() {
  const raw = process.env.RADIO_STREAM_URL;
  let stream: string | undefined;
  try { if (raw && new URL(raw).protocol === "https:") stream = raw; } catch {}
  return (
    <section className="mx-auto max-w-3xl px-4 py-12">
      <div className="rounded-3xl bg-[#071D4D] p-8 text-white shadow-xl">
        <p className="text-sm uppercase tracking-widest text-amber-300">Maison de Sagesse et d’Adoration</p>
        <h1 className="mt-4 text-4xl font-bold">Radio MSA</h1>
        <p className="mt-3 text-lg">Les enseignements de Jacques Amessan</p>
        <p className="mt-6 text-sm" role="status">{stream ? "Flux disponible à l’écoute" : "La radio est en préparation."}</p>
        {stream && <div className="mt-4"><ListenButton track={{ id: "radio-msa", slug: "radio", title: "Radio MSA", artist: "Jacques Amessan", cover: "/radio-cover.svg", src: stream, live: true }} /></div>}
        <p className="mt-6 text-sm">La foi vient de ce qu’on entend. — Romains 10:17</p>
      </div>
      <h2 className="mt-10 text-2xl font-semibold">Retrouver les enseignements</h2>
      <div className="mt-4 flex flex-wrap gap-4">
        <a className="underline" href="https://www.youtube.com/@JACAMESSANLIVE" target="_blank" rel="noopener noreferrer">Jacques Amessan Live</a>
        <a className="underline" href="https://www.youtube.com/@lamaisondesagesse" target="_blank" rel="noopener noreferrer">Maison de Sagesse et d’Adoration</a>
      </div>
    </section>
  );
}
