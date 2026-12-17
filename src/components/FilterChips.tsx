"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

export function FilterChips({ param, options, current, all, small }: { param: string; options: { value: string; label: string }[]; current?: string; all: string; small?: boolean }) {
  const path = usePathname();
  const sp = useSearchParams();
  const href = (v?: string) => {
    const p = new URLSearchParams(sp.toString());
    if (v) p.set(param, v); else p.delete(param);
    p.delete("page");
    return `${path}${p.toString() ? `?${p}` : ""}`;
  };
  return (
    <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 py-1">
      <Link href={href()} className={`chip shrink-0 ${small ? "text-xs" : ""} ${!current ? "chip-on" : "chip-off"}`}>{all}</Link>
      {options.map((o) => (
        <Link key={o.value} href={href(o.value)} className={`chip shrink-0 ${small ? "text-xs" : ""} ${current === o.value ? "chip-on" : "chip-off"}`}>{o.label}</Link>
      ))}
    </div>
  );
}
