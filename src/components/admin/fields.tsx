import type { ReactNode } from "react";

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Text({ label, name, defaultValue, required, hint, type = "text", placeholder, className, maxLength }: {
  label: string; name: string; defaultValue?: string | number | null; required?: boolean; hint?: string; type?: string; placeholder?: string; className?: string; maxLength?: number;
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      <input className="input" name={name} type={type} defaultValue={defaultValue ?? ""} required={required} placeholder={placeholder} maxLength={maxLength} />
    </Field>
  );
}

export function Area({ label, name, defaultValue, rows = 4, hint, required }: { label: string; name: string; defaultValue?: string | null; rows?: number; hint?: string; required?: boolean }) {
  return (
    <Field label={label} hint={hint}>
      <textarea className="input" name={name} rows={rows} defaultValue={defaultValue ?? ""} required={required} />
    </Field>
  );
}

export function Select({ label, name, defaultValue, options, empty, hint, className }: {
  label: string; name: string; defaultValue?: string | null; options: { value: string; label: string }[]; empty?: string; hint?: string; className?: string;
}) {
  return (
    <Field label={label} hint={hint} className={className}>
      <select className="input" name={name} defaultValue={defaultValue ?? ""}>
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </Field>
  );
}

export function Check({ label, name, defaultChecked }: { label: string; name: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} /> {label}
    </label>
  );
}

export function Grid({ children, cols = 2 }: { children: ReactNode; cols?: 2 | 3 }) {
  return <div className={`grid gap-4 ${cols === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>{children}</div>;
}
