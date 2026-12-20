import Link from "next/link";
import { Users, Send, CalendarClock, AlertTriangle, Eye, Heart, Plus, Activity, Zap } from "lucide-react";
import { serverDb } from "@/lib/supabase/server";
import { PageHeader, Stat, StatGrid, Card, Badge, Avatar, fmtDate, Empty } from "@/components/ui";
import { ComboChart, Donut, HBars, compact } from "@/components/charts";
import { summarize, engagementRate, type PubRow } from "@/lib/analytics";

export const dynamic = "force-dynamic";

const STATUS_COLORS: Record<string, [string, string]> = {
  published: ["Опубліковано", "#0b7a69"], scheduled: ["Заплановано", "#378add"], queued: ["У черзі", "#85b7eb"], publishing: ["Публікується", "#85b7eb"],
  paused: ["Призупинено", "#c9a227"], failed: ["Помилка", "#a32d2d"], draft: ["Чернетка", "#878787"], cancelled: ["Скасовано", "#d1d1d1"],
};

export default async function Dashboard() {
  const db = await serverDb();
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const [{ data: ov }, { data: accounts }, { data: stats }, { data: upcoming }, { data: errors }, { data: recent }] = await Promise.all([
    db.rpc("network_overview"),
    db.from("accounts").select("id, username, avatar_url, status, followers_count").order("username"),
    db.from("account_stats").select("*"),
    db.from("publications").select("id, scheduled_at, status, account:accounts(username), post:posts(text)")
      .in("status", ["scheduled", "queued", "publishing"]).order("scheduled_at").limit(6),
    db.from("logs").select("id, created_at, message, level").in("level", ["error", "warn"]).order("created_at", { ascending: false }).limit(5),
    db.from("publications").select("status, published_at, scheduled_at, account_id, account:accounts(username), post:posts(text, media, first_comment), insight:publication_insights(views, likes, replies, reposts)")
      .gte("scheduled_at", since).limit(5000),
  ]);
  const o = (ov ?? {}) as Record<string, number>;
  const byAcc = new Map((stats ?? []).map((s: any) => [s.account_id, s]));
  const S = summarize((recent ?? []) as unknown as PubRow[], 14);
  const er = engagementRate(S.totals);
  const statusItems = [...S.byStatus.entries()].map(([k, v]) => ({ label: STATUS_COLORS[k]?.[0] ?? k, value: v, color: STATUS_COLORS[k]?.[1] ?? "#94a3b8" })).sort((a, b) => b.value - a.value);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Стан мережі акаунтів · останні 14 днів"
        actions={<><Link href="/analytics" className="btn-ghost"><Activity size={15} />Аналітика</Link><Link href="/posts/new" className="btn-primary"><Plus size={16} />Новий пост</Link></>} />

      <StatGrid>
        <Stat label="Акаунтів" icon={<Users size={16} />} value={o.accounts_total ?? 0} hint={`${o.accounts_active ?? 0} активних`} />
        <Stat label="Опубліковано" icon={<Send size={16} />} tone="good" value={compact(Number(o.published_total ?? 0))} hint={`${o.published_24h ?? 0} за 24 год`} spark={S.published} delta={S.delta.published} />
        <Stat label="Заплановано" icon={<CalendarClock size={16} />} value={o.scheduled ?? 0} hint="у черзі" />
        <Stat label="Перегляди" icon={<Eye size={16} />} value={compact(Number(o.views_total ?? 0))} hint="усього" spark={S.views} delta={S.delta.views} />
        <Stat label="Залученість" icon={<Heart size={16} />} value={`${er.toFixed(1)}%`} hint={`${compact(S.totals.likes)} вподобань`} spark={S.likes} delta={S.delta.likes} />
        <Stat label="Проблеми" icon={<AlertTriangle size={16} />} tone={(o.accounts_problem || o.failed) ? "bad" : "default"} value={(o.accounts_problem ?? 0) + (o.failed ?? 0)} hint={`${o.accounts_problem ?? 0} акаунтів · ${o.failed ?? 0} невдалих`} />
      </StatGrid>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Публікації та перегляди" hint="за днями, Київ" className="lg:col-span-2">
          <ComboChart labels={S.axis.map((d) => d.label)} bars={S.published} line={S.views} barLabel="Публікацій" lineLabel="Переглядів" />
        </Card>
        <Card title="Статуси публікацій" hint="за 30 днів">
          {statusItems.length ? <Donut items={statusItems} size={150} stacked /> : <p className="text-sm text-muted">Даних ще немає</p>}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Топ акаунтів за переглядами" hint="14 днів" actions={<Link href="/analytics" className="text-xs font-medium text-accent hover:underline">Більше →</Link>}>
          {S.accounts.length ? <HBars items={S.accounts.slice(0, 6).map((a) => ({ label: `@${a.name}`, value: a.views, sub: `${a.posts} пост.` }))} /> : <p className="text-sm text-muted">Даних ще немає</p>}
        </Card>
        <Card title="Найближчі публікації" actions={<Link href="/scheduler" className="text-xs font-medium text-accent hover:underline">Календар →</Link>}>
          {upcoming?.length ? (
            <ul className="space-y-3.5">
              {upcoming.map((p: any) => (
                <li key={p.id} className="flex gap-3">
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-tint text-accent"><Zap size={14} /></div>
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="flex items-center justify-between gap-2"><span className="truncate font-medium">@{p.account?.username}</span><span className="shrink-0 text-xs text-muted">{fmtDate(p.scheduled_at)}</span></div>
                    <div className="truncate text-xs text-muted">{p.post?.text || "(медіа)"}</div>
                  </div>
                </li>
              ))}
            </ul>
          ) : <p className="text-sm text-muted">Немає запланованих публікацій</p>}
        </Card>
        <Card title="Останні попередження" actions={<Link href="/logs" className="text-xs font-medium text-accent hover:underline">Логи →</Link>}>
          {errors?.length ? (
            <ul className="space-y-3">
              {errors.map((l: any) => (
                <li key={l.id} className="rounded-lg bg-canvas p-3 text-sm"><div className="flex items-center gap-2"><Badge status={l.level} /><span className="text-xs text-muted">{fmtDate(l.created_at)}</span></div><div className="mt-1.5 line-clamp-2 text-xs text-ink/80">{l.message}</div></li>
              ))}
            </ul>
          ) : <div className="flex items-center gap-2 text-sm text-accent-dark"><i className="h-2 w-2 rounded-full bg-accent" />Все спокійно</div>}
        </Card>
      </div>

      <Card title="Акаунти" className="mt-4">
        {accounts?.length ? (
          <div className="-m-5 overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-line/70 bg-canvas/50"><tr><th className="th">Акаунт</th><th className="th">Статус</th><th className="th text-right">Опубл.</th><th className="th text-right">Заплан.</th><th className="th text-right">Помилки</th><th className="th text-right">Підписники</th></tr></thead>
              <tbody className="divide-y divide-line/70">
                {accounts.slice(0, 10).map((a: any) => {
                  const s: any = byAcc.get(a.id) ?? {};
                  return (
                    <tr key={a.id} className="transition hover:bg-canvas">
                      <td className="td"><Link href={`/accounts/${a.id}`} className="flex items-center gap-2.5 font-medium"><Avatar url={a.avatar_url} name={a.username} size={28} />@{a.username}</Link></td>
                      <td className="td"><Badge status={a.status} /></td>
                      <td className="td text-right tabular-nums">{s.published ?? 0}</td>
                      <td className="td text-right tabular-nums">{s.scheduled ?? 0}</td>
                      <td className="td text-right tabular-nums">{s.failed ? <span className="font-medium text-rose-600">{s.failed}</span> : 0}</td>
                      <td className="td text-right tabular-nums">{a.followers_count != null ? a.followers_count.toLocaleString("uk-UA") : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : <Empty title="Ще немає акаунтів" text="Підключіть перший Threads-акаунт через офіційну авторизацію Meta." action={<Link href="/accounts" className="btn-primary">Підключити</Link>} />}
      </Card>
    </>
  );
}
