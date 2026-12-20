import clsx from "clsx";
import type { ReactNode } from "react";
import { ArrowUpRight, ArrowDownRight, Inbox } from "lucide-react";
import { Sparkline } from "./charts";

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="rise mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, children, className, actions, hint }: { title?: string; children: ReactNode; className?: string; actions?: ReactNode; hint?: string }) {
  return (
    <section className={clsx("card rise overflow-hidden", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div><h2 className="text-sm font-bold">{title}</h2>{hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}</div>{actions}
        </div>
      )}
      <div className={title ? "p-5" : ""}>{children}</div>
    </section>
  );
}

type Tone = "default" | "good" | "bad" | "warn";
const statTone: Record<Tone, { spark: string; value: string }> = {
  default: { spark: "#0b7a69", value: "" },
  good: { spark: "#0b7a69", value: "" },
  bad: { spark: "#c0392b", value: "text-rose-700" },
  warn: { spark: "#b7791f", value: "text-amber-700" },
};

/** Смуга показників: клітинки з тонкими роздільниками замість окремих карток. */
export function StatGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={clsx("rise grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line md:grid-cols-3 xl:grid-cols-6", className)}>{children}</div>;
}

export function Stat({ label, value, hint, tone = "default", icon, spark, delta }: {
  label: string; value: ReactNode; hint?: string; tone?: Tone; icon?: ReactNode; spark?: number[]; delta?: number | null;
}) {
  const t = statTone[tone];
  return (
    <div className="bg-white p-4">
      <div className="flex items-center justify-between gap-2 text-xs text-muted"><span>{label}</span>{icon && <span className="text-muted/70">{icon}</span>}</div>
      <div className={clsx("mt-2 text-[24px] font-bold leading-none tracking-tight tabular-nums", t.value)}>{value}</div>
      <div className="mt-2 flex min-h-[20px] items-center gap-1.5 text-xs text-muted">
        {delta != null && Number.isFinite(delta) && (
          <span className={clsx("inline-flex shrink-0 items-center font-medium", delta >= 0 ? "text-mint" : "text-rose-700")}>
            {delta >= 0 ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{Math.abs(Math.round(delta))}%
          </span>
        )}
        {hint && <span className="truncate">{hint}</span>}
      </div>
      {spark && spark.length > 1 && <div className="-mx-1 mt-2"><Sparkline data={spark} color={t.spark} width={200} height={28} fluid /></div>}
    </div>
  );
}

const tones: Record<string, string> = {
  active: "bg-tint text-accent-dark ",
  published: "bg-tint text-accent-dark ",
  ok: "bg-tint text-accent-dark ",
  scheduled: "bg-blue-50 text-blue-800 ",
  queued: "bg-blue-50 text-blue-800 ",
  publishing: "bg-blue-50 text-blue-800 ",
  draft: "bg-gray-50 text-gray-600 ",
  paused: "bg-amber-50 text-amber-700 ",
  rate_limited: "bg-amber-50 text-amber-700 ",
  warn: "bg-amber-50 text-amber-700 ",
  unknown: "bg-gray-50 text-gray-600 ",
  cancelled: "bg-gray-50 text-gray-500 ",
  completed: "bg-gray-50 text-gray-600 ",
  failed: "bg-red-50 text-red-800 ",
  error: "bg-red-50 text-red-800 ",
  auth_error: "bg-red-50 text-red-800 ",
  disconnected: "bg-gray-100 text-gray-500 ",
  info: "bg-blue-50 text-blue-800 ",
  debug: "bg-gray-50 text-gray-500 ",
};

const labels: Record<string, string> = {
  active: "Активний", published: "Опубліковано", scheduled: "Заплановано", queued: "У черзі", publishing: "Публікується",
  draft: "Чернетка", paused: "Призупинено", rate_limited: "Ліміт", cancelled: "Скасовано", failed: "Помилка",
  auth_error: "Потрібна авторизація", disconnected: "Відключено", ok: "Доступно", error: "Помилка", unknown: "Не перевірено",
  completed: "Завершено", warn: "warn", info: "info", debug: "debug",
};

export function Badge({ status, children }: { status: string; children?: ReactNode }) {
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium ", tones[status] ?? tones.unknown)}>
      {children ?? labels[status] ?? status}
    </span>
  );
}

export function Empty({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-tint text-accent"><Inbox size={20} /></div>
      <div className="text-sm font-semibold">{title}</div>
      {text && <p className="mt-1 max-w-md text-sm text-muted">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Avatar({ url, name, size = 32 }: { url?: string | null; name: string; size?: number }) {
  return url
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={url} alt="" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />
    : <div className="flex items-center justify-center rounded-full bg-tint text-xs font-bold text-accent-dark" style={{ width: size, height: size, fontSize: Math.max(10, size * 0.36) }}>
        {name.slice(0, 2).toUpperCase()}
      </div>;
}

export function fmtDate(s?: string | null) {
  if (!s) return "—";
  return new Date(s).toLocaleString("uk-UA", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Kyiv" });
}
