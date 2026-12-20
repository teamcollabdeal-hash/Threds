/** Агрегація статистики з публікацій + інсайтів (для Dashboard та Analytics). */
export interface PubRow {
  status: string; published_at: string | null; scheduled_at: string;
  account_id?: string; account?: { username?: string } | null;
  post?: { text?: string; media?: unknown[]; first_comment?: string | null } | null;
  insight?: { views?: number | null; likes?: number | null; replies?: number | null; reposts?: number | null } | { views?: number | null; likes?: number | null; replies?: number | null; reposts?: number | null }[] | null;
  permalink?: string | null; comment_status?: string | null;
}

const one = <T,>(x: T | T[] | null | undefined): T | null => (Array.isArray(x) ? x[0] ?? null : x ?? null);
export const ins = (p: PubRow) => {
  const i = one(p.insight) ?? {};
  return { views: i.views ?? 0, likes: i.likes ?? 0, replies: i.replies ?? 0, reposts: i.reposts ?? 0 };
};

const KYIV = "Europe/Kyiv";
const dayKey = (d: Date) => new Intl.DateTimeFormat("sv-SE", { timeZone: KYIV }).format(d); // YYYY-MM-DD
const hourDow = (d: Date) => {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone: KYIV, hour: "2-digit", hour12: false, weekday: "short" }).formatToParts(d);
  const h = Number(parts.find((p) => p.type === "hour")!.value) % 24;
  const w = parts.find((p) => p.type === "weekday")!.value;
  return { h, dow: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(w) };
};

export function lastDays(n: number, now = Date.now()) {
  return [...Array(n)].map((_, i) => {
    const d = new Date(now - (n - 1 - i) * 86400_000);
    return { key: dayKey(d), label: d.toLocaleDateString("uk-UA", { day: "2-digit", month: "2-digit", timeZone: KYIV }) };
  });
}

export function summarize(pubs: PubRow[], days: number, now = Date.now()) {
  const axis = lastDays(days, now);
  const idx = new Map(axis.map((d, i) => [d.key, i]));
  const published = Array(days).fill(0), views = Array(days).fill(0), likes = Array(days).fill(0), replies = Array(days).fill(0), reposts = Array(days).fill(0);
  const heat = Array.from({ length: 7 }, () => Array(24).fill(0));
  const heatN = Array.from({ length: 7 }, () => Array(24).fill(0));
  const byStatus = new Map<string, number>();
  const byAcc = new Map<string, { name: string; posts: number; views: number; likes: number; replies: number }>();
  const fmt = { text: { n: 0, views: 0 }, media: { n: 0, views: 0 }, comment: { n: 0, views: 0 } };
  const totals = { views: 0, likes: 0, replies: 0, reposts: 0, published: 0 };

  for (const p of pubs) {
    byStatus.set(p.status, (byStatus.get(p.status) ?? 0) + 1);
    if (p.status !== "published" || !p.published_at) continue;
    const when = new Date(p.published_at);
    const i = idx.get(dayKey(when));
    const m = ins(p);
    if (i === undefined) continue;
    published[i]++; views[i] += m.views; likes[i] += m.likes; replies[i] += m.replies; reposts[i] += m.reposts;
    totals.published++; totals.views += m.views; totals.likes += m.likes; totals.replies += m.replies; totals.reposts += m.reposts;
    const { h, dow } = hourDow(when);
    heat[dow][h] += m.views; heatN[dow][h]++;
    const k = p.account_id ?? p.account?.username ?? "?";
    const a = byAcc.get(k) ?? { name: p.account?.username ?? "?", posts: 0, views: 0, likes: 0, replies: 0 };
    a.posts++; a.views += m.views; a.likes += m.likes; a.replies += m.replies; byAcc.set(k, a);
    const kind = (p.post?.media?.length ?? 0) > 0 ? "media" : "text";
    fmt[kind].n++; fmt[kind].views += m.views;
    if (p.post?.first_comment) { fmt.comment.n++; fmt.comment.views += m.views; }
  }
  const heatAvg = heat.map((r, d) => r.map((v, h) => (heatN[d][h] ? Math.round(v / heatN[d][h]) : 0)));
  const top = pubs.filter((p) => p.status === "published").map((p) => ({ p, ...ins(p) }))
    .sort((a, b) => (b.views + b.likes * 8 + b.replies * 15) - (a.views + a.likes * 8 + a.replies * 15)).slice(0, 6);
  const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
  const half = Math.floor(days / 2);
  const delta = (a: number[]) => { const prev = sum(a.slice(0, half)), cur = sum(a.slice(half)); return prev ? ((cur - prev) / prev) * 100 : cur ? 100 : null; };
  return { axis, published, views, likes, replies, reposts, heat: heatAvg, byStatus, accounts: [...byAcc.values()].sort((a, b) => b.views - a.views), fmt, totals, top,
    delta: { published: delta(published), views: delta(views), likes: delta(likes), replies: delta(replies) } };
}

export function engagementRate(t: { views: number; likes: number; replies: number; reposts: number }) {
  return t.views ? ((t.likes + t.replies + t.reposts) / t.views) * 100 : 0;
}
