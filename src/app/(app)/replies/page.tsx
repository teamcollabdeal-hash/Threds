import { serverDb } from "@/lib/supabase/server";
import { clientForAccount } from "@/lib/accounts";
import { PageHeader, Empty, fmtDate } from "@/components/ui";
import { RefreshStatsButton } from "@/components/RefreshStatsButton";
import { requireUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
const LIMIT = 15;

type Reply = { id: string; text?: string; username?: string; timestamp?: string; permalink?: string };

/** Відповіді читаються наживо з Threads API (threads_read_replies) для останніх опублікованих постів. */
export default async function Replies() {
  await requireUser();
  const db = await serverDb();
  const { data: pubs } = await db.from("publications")
    .select("id, published_at, permalink, threads_media_id, account:accounts(id, username, threads_user_id, network_config_id), post:posts(text), insight:publication_insights(views, likes, replies)")
    .eq("status", "published").not("threads_media_id", "is", null)
    .order("published_at", { ascending: false }).limit(LIMIT);

  const clients = new Map<string, Awaited<ReturnType<typeof clientForAccount>>>();
  const items = await Promise.all((pubs ?? []).map(async (p: any) => {
    let replies: Reply[] = []; let error: string | null = null;
    try {
      const acc = p.account;
      if (!clients.has(acc.id)) clients.set(acc.id, await clientForAccount(acc));
      const r = await clients.get(acc.id)!.replies(p.threads_media_id);
      replies = r.data ?? [];
    } catch (e) { error = (e as Error).message; }
    return { p, replies, error };
  }));

  return (
    <>
      <PageHeader title="Відповіді" subtitle="Коментарі під вашими постами (наживо з Threads)" actions={<RefreshStatsButton />} />
      {!items.length ? <Empty title="Ще немає опублікованих постів" /> : (
        <div className="space-y-4">
          {items.map(({ p, replies, error }) => (
            <div key={p.id} className="card p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="line-clamp-2 font-medium">{p.post?.text}</div>
                  <div className="mt-1 text-xs text-muted">
                    @{p.account?.username} · {fmtDate(p.published_at)}
                    {p.permalink && <> · <a href={p.permalink} target="_blank" className="underline">відкрити в Threads</a></>}
                  </div>
                </div>
                <div className="flex gap-4 text-center text-xs text-muted">
                  <div><div className="text-base font-bold text-ink tabular-nums">{p.insight?.views ?? "—"}</div>перегляди</div>
                  <div><div className="text-base font-bold text-ink tabular-nums">{p.insight?.likes ?? "—"}</div>лайки</div>
                  <div><div className="text-base font-bold text-ink tabular-nums">{error ? "—" : replies.length}</div>відповіді</div>
                </div>
              </div>
              {error && <div className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Не вдалося отримати відповіді: {error}</div>}
              {!error && replies.length === 0 && <div className="mt-3 text-sm text-muted">Поки без відповідей</div>}
              {replies.length > 0 && (
                <ul className="mt-3 divide-y divide-line/70 border-t border-line/70">
                  {replies.map((r) => (
                    <li key={r.id} className="py-2.5 text-sm">
                      <div className="flex items-center gap-2 text-xs text-muted">
                        <span className={r.username === p.account?.username ? "font-bold text-accent-dark" : "font-bold text-ink"}>@{r.username}{r.username === p.account?.username && " (ви)"}</span>
                        {r.timestamp && <span>{fmtDate(r.timestamp)}</span>}
                        {r.permalink && <a href={r.permalink} target="_blank" className="underline">відповісти</a>}
                      </div>
                      <div className="mt-0.5 whitespace-pre-wrap">{r.text}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );
}
