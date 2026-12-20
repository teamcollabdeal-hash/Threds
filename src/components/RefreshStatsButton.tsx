"use client";
import { useState, useTransition } from "react";
import { refreshStats } from "@/app/actions/stats";

export function RefreshStatsButton() {
  const [msg, setMsg] = useState<string | null>(null);
  const [p, start] = useTransition();
  return (
    <button className="btn-ghost" disabled={p} onClick={() => start(async () => {
      const r = await refreshStats();
      setMsg(r.ok ? "Оновлено" : `Помилка: ${r.error}`);
      setTimeout(() => setMsg(null), 4000);
    })}>{p ? "Оновлення…" : msg ?? "Оновити статистику"}</button>
  );
}
