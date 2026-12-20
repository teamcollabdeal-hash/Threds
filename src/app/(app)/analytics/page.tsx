import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { serverDb } from "@/lib/supabase/server";
import { PageHeader, Card, Stat, StatGrid, fmtDate } from "@/components/ui";
import { ComboChart, AreaChart, Donut, HBars, Heatmap, PALETTE, compact } from "@/components/charts";
import { summarize, engagementRate, type PubRow } from "@/lib/analytics";
import { Eye, Heart, MessageCircle, Repeat2, Percent, Send } from "lucide-react";

export const dynamic = "force-dynamic";
const RANGES = [7, 14, 30, 60] as const;

export default async function Analytics({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const days = (RANGES as readonly number[]).includes(Number(sp.range)) ? Number(sp.range) : 30;
  const db = await serverDb();
  const since = new Date(Date.now() - days * 86400_000).toISOString();
  const [{ data: pubs }, { data: ai }, { data: accounts }] = await Promise.all([
    db.from("publications").select("status, published_at, scheduled_at, account_id, permalink, account:accounts(username), post:posts(text, media, first_comment), insight:publication_insights(views, likes, replies, reposts)")
      .gte("scheduled_at", since).limit(10000),
    db.from("account_insights").select("account_id, day, followers_count").gte("day", since.slice(0, 10)).order("day"),
    db.from("accounts").select("id, followers_count"),
  ]);
  const S = summarize((pubs ?? []) as unknown as PubRow[], days);
  const er = engagementRate(S.totals);

  // підписники мережі по днях (сума останніх відомих значень по акаунтах)
  const last = new Map<string, number>();
  const rowsByDay = new Map<string, { account_id: string; followers_count: number | null }[]>();
  for (const r of (ai ?? []) as any[]) { const k = String(r.day).slice(0, 10); (rowsByDay.get(k) ?? rowsByDay.set(k, []).get(k)!).push(r); }
  const followers = S.axis.map(({ key }) => { for (const r of rowsByDay.get(key) ?? []) if (r.followers_count != null) last.set(r.account_id, r.followers_count); return [...last.values()].reduce((s, x) => s + x, 0); });
  const hasFollowers = followers.some((v) => v > 0);
  const followersNow = (accounts ?? []).reduce((s: number, a: any) => s + (a.followers_count ?? 0), 0);

  const avg = (x: { n: number; views: number }) => (x.n ? Math.round(x.views / x.n) : 0);
  const best = (() => { let b = { v: 0, d: 0, h: 0 }; S.heat.forEach((r, d) => r.forEach((v, h) => { if (v > b.v) b = { v, d, h }; })); return b.v ? `${["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"][b.d]}, ${String(b.h).padStart(2, "0")}:00` : null; })();

  return (
    <>
      <PageHeader title="Analytics" subtitle={`Статистика взаємодій за ${days} днів · дані з Threads API оновлюються щогодини`}
        actions={<div className="inline-flex rounded-lg border border-line bg-white p-0.5 text-sm">
          {RANGES.map((r) => <Link key={r} href={`?range=${r}`} className={r === days ? "rounded-md bg-tint px-3 py-1.5 font-bold text-accent-dark" : "rounded-md px-3 py-1.5 text-muted hover:text-ink"}>{r} дн.</Link>)}
        </div>} />

      <StatGrid>
        <Stat label="Публікацій" icon={<Send size={16} />} value={S.totals.published} spark={S.published} delta={S.delta.published} hint="vs попер. період" />
        <Stat label="Перегляди" icon={<Eye size={16} />} value={compact(S.totals.views)} spark={S.views} delta={S.delta.views} tone="good" />
        <Stat label="Вподобання" icon={<Heart size={16} />} value={compact(S.totals.likes)} spark={S.likes} delta={S.delta.likes} />
        <Stat label="Відповіді" icon={<MessageCircle size={16} />} value={compact(S.totals.replies)} spark={S.replies} delta={S.delta.replies} />
        <Stat label="Репости" icon={<Repeat2 size={16} />} value={compact(S.totals.reposts)} spark={S.reposts} />
        <Stat label="Залученість" icon={<Percent size={16} />} value={`${er.toFixed(1)}%`} hint="(♥ + відп. + репости) / перегляди" tone="good" />
      </StatGrid>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Динаміка" hint="публікації та перегляди за днями" className="lg:col-span-2">
          <ComboChart labels={S.axis.map((d) => d.label)} bars={S.published} line={S.views} barLabel="Публікацій" lineLabel="Переглядів" />
        </Card>
        <Card title="Взаємодії" hint="структура за період">
          <Donut size={150} stacked items={[
            { label: "Вподобання", value: S.totals.likes, color: PALETTE[0] }, { label: "Відповіді", value: S.totals.replies, color: PALETTE[1] }, { label: "Репости", value: S.totals.reposts, color: PALETTE[2] },
          ]} center={<><div className="text-xl font-semibold tabular-nums">{compact(S.totals.likes + S.totals.replies + S.totals.reposts)}</div><div className="text-[11px] text-muted">дій</div></>} />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card title="Коли публікувати" hint={best ? `Найкращий слот за переглядами: ${best} (Київ)` : "середні перегляди посту за слотом, Київ"} className="lg:col-span-2">
          <Heatmap grid={S.heat} label="сер. перегляди" />
        </Card>
        <Card title="Формат контенту" hint="середні перегляди на пост">
          <HBars items={[
            { label: "Текст", value: avg(S.fmt.text), sub: `${S.fmt.text.n} пост.` },
            { label: "З фото / відео", value: avg(S.fmt.media), sub: `${S.fmt.media.n} пост.` },
            { label: "З першим коментарем", value: avg(S.fmt.comment), sub: `${S.fmt.comment.n} пост.` },
          ]} />
          <p className="mt-4 rounded-lg bg-canvas p-3 text-xs leading-relaxed text-muted">Порівнюйте формати між собою: чим більше постів, тим точніший висновок. Посилання в першому коментарі не знижує охоплення основного допису.</p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Рейтинг акаунтів" hint="перегляди · вподобання · відповіді">
          {S.accounts.length ? <HBars items={S.accounts.slice(0, 8).map((a) => ({ label: `@${a.name}`, value: a.views, sub: `♥ ${compact(a.likes)} · 💬 ${a.replies} · ${a.posts} пост.` }))} /> : <p className="text-sm text-muted">Даних ще немає</p>}
        </Card>
        <Card title="Підписники мережі" hint={followersNow ? `Зараз: ${followersNow.toLocaleString("uk-UA")}` : undefined}>
          {hasFollowers ? <AreaChart labels={S.axis.map((d) => d.label)} data={followers} color="#0b7a69" unit=" підп." /> : <p className="text-sm text-muted">Зʼявиться після першої синхронізації статистики (кожну годину).</p>}
        </Card>
      </div>

      <Card title="Найкращі публікації" hint="за переглядами, вподобаннями та відповідями" className="mt-4">
        {S.top.length ? (
          <div className="-m-5 overflow-x-auto"><table className="w-full">
            <thead className="border-b border-line/70 bg-canvas/50"><tr><th className="th">#</th><th className="th">Пост</th><th className="th">Акаунт</th><th className="th text-right">Перегл.</th><th className="th text-right">♥</th><th className="th text-right">💬</th><th className="th">Дата</th></tr></thead>
            <tbody className="divide-y divide-line/70">{S.top.map(({ p, views, likes, replies }, i) => (
              <tr key={i} className="hover:bg-canvas">
                <td className="td"><span className="flex h-6 w-6 items-center justify-center rounded-md bg-tint text-xs font-bold text-accent-dark">{i + 1}</span></td>
                <td className="td max-w-lg"><div className="line-clamp-2">{p.post?.text || "(медіа)"}</div></td>
                <td className="td text-muted">@{p.account?.username}</td>
                <td className="td text-right font-medium tabular-nums">{views.toLocaleString("uk-UA")}</td>
                <td className="td text-right tabular-nums">{likes}</td><td className="td text-right tabular-nums">{replies}</td>
                <td className="td whitespace-nowrap text-xs text-muted">{p.permalink ? <a href={p.permalink} target="_blank" className="inline-flex items-center gap-1 hover:text-accent">{fmtDate(p.published_at)}<ExternalLink size={11} /></a> : fmtDate(p.published_at)}</td>
              </tr>))}</tbody></table></div>
        ) : <p className="text-sm text-muted">Опублікованих постів зі статистикою ще немає.</p>}
      </Card>
    </>
  );
}
