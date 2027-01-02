"use client";
import { useState, useTransition } from "react";
import { leaderboardVisibilityAction } from "@/app/lecons/actions";

export function LeaderboardVisibility({ visible }: { visible: boolean }) {
  const [on, setOn] = useState(visible);
  const [pending, start] = useTransition();
  return (
    <label className="flex cursor-pointer items-start gap-2 text-xs text-slate-600">
      <input type="checkbox" className="mt-0.5" checked={on} disabled={pending}
        onChange={(e) => { const v = e.target.checked; setOn(v); start(async () => { const r = await leaderboardVisibilityAction(v); if (r.error) setOn(!v); }); }} />
      Apparaître sous mon nom dans le classement (vos points restent comptés dans tous les cas).
    </label>
  );
}
