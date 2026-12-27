import Link from "next/link";
import { refHref } from "@/lib/bible/refs";
import { segments } from "@/lib/teaching/rich";

// Texte d'une fiche : paragraphes, listes « - », et références bibliques reliées au lecteur.
export function RefInline({ text }: { text: string }) {
  return <>{segments(text).map((s, i) => s.ref
    ? <Link key={i} href={refHref(s.ref)} className="font-medium text-msa-sky hover:underline">{s.text}</Link>
    : <span key={i}>{s.text}</span>)}</>;
}

export function RefText({ text, className = "" }: { text: string; className?: string }) {
  const blocks = text.replace(/\r\n?/g, "\n").split(/\n{2,}/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={`space-y-3 leading-relaxed ${className}`}>
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
          return <ul key={i} className="list-disc space-y-1 pl-5">{lines.map((l, j) => <li key={j}><RefInline text={l.replace(/^\s*[-•*]\s+/, "")} /></li>)}</ul>;
        }
        return <p key={i}>{lines.map((l, j) => <span key={j}>{j > 0 && <br />}<RefInline text={l} /></span>)}</p>;
      })}
    </div>
  );
}
