import type { ReactNode } from "react";

/* Легкі SVG-графіки без залежностей: рендеряться на сервері, підказки — через <title>. */

export const PALETTE = ["#0b7a69", "#378add", "#c9a227", "#7f77dd", "#d85a30", "#a32d2d", "#878787"];
const nf = (n: number) => (n >= 10_000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k` : n.toLocaleString("uk-UA"));
export { nf as compact };

function smooth(pts: [number, number][]) {
  if (pts.length < 2) return pts.map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join("");
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], cx = (x0 + x1) / 2;
    d += ` C${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

/** Міні-лінія для KPI-карток. */
export function Sparkline({ data, color = "#0b7a69", height = 36, width = 120, fluid = false }: { data: number[]; color?: string; height?: number; width?: number; fluid?: boolean }) {
  const max = Math.max(1, ...data), min = Math.min(...data, 0);
  const pts = data.map((v, i) => [(i / Math.max(1, data.length - 1)) * width, height - 3 - ((v - min) / (max - min || 1)) * (height - 8)] as [number, number]);
  const line = smooth(pts);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={fluid ? "100%" : width} height={height} preserveAspectRatio="none" className="overflow-visible" aria-hidden>
      <path d={`${line} L${width},${height} L0,${height} Z`} fill={color} fillOpacity=".08" className="fade" />
      <path d={line} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" vectorEffect="non-scaling-stroke" className="draw" style={{ ["--len" as any]: 600 }} />
    </svg>
  );
}

/** Стовпці (публікації) + згладжена площа (перегляди) на другій осі. */
export function ComboChart({ labels, bars, line, barLabel, lineLabel, height = 240 }: {
  labels: string[]; bars: number[]; line: number[]; barLabel: string; lineLabel: string; height?: number;
}) {
  const W = 720, H = height, pl = 34, pr = 40, pt = 14, pb = 26;
  const iw = W - pl - pr, ih = H - pt - pb, n = labels.length;
  const bm = Math.max(1, ...bars), lm = Math.max(1, ...line);
  const step = iw / n, bw = Math.min(26, step * 0.52);
  const x = (i: number) => pl + step * i + step / 2;
  const yb = (v: number) => pt + ih - (v / bm) * ih;
  const yl = (v: number) => pt + ih - (v / lm) * ih;
  const pts = line.map((v, i) => [x(i), yl(v)] as [number, number]);
  const path = smooth(pts);
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  return (
    <div>
      <div className="mb-3 flex flex-wrap gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-accent" />{barLabel}</span>
        <span className="inline-flex items-center gap-1.5"><i className="h-0.5 w-4 rounded bg-ink" />{lineLabel}</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${barLabel} та ${lineLabel}`}>
        {ticks.map((t) => {
          const y = pt + ih - t * ih;
          return (
            <g key={t}>
              <line x1={pl} x2={W - pr} y1={y} y2={y} stroke="#e3e8e5" strokeDasharray={t ? "3 5" : undefined} />
              <text x={pl - 8} y={y + 3} textAnchor="end" fontSize="10" fill="#5b6470">{nf(Math.round(bm * t))}</text>
              <text x={W - pr + 8} y={y + 3} fontSize="10" fill="#5b6470">{nf(Math.round(lm * t))}</text>
            </g>
          );
        })}
        <path d={`${path} L${x(n - 1)},${pt + ih} L${x(0)},${pt + ih} Z`} fill="#0b7a69" fillOpacity=".08" className="fade" />
        {bars.map((v, i) => (
          <g key={i}>
            <rect x={x(i) - bw / 2} y={yb(v)} width={bw} height={Math.max(2, pt + ih - yb(v))} rx={4} fill="#0b7a69" className="grow" style={{ animationDelay: `${i * 30}ms` }}>
              <title>{`${labels[i]}: ${v} публ. · ${line[i].toLocaleString("uk-UA")} перегл.`}</title>
            </rect>
          </g>
        ))}
        <path d={path} fill="none" stroke="#1d2129" strokeWidth="2" strokeLinecap="round" className="draw" style={{ ["--len" as any]: 1600 }} />
        {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.8" fill="#fff" stroke="#1d2129" strokeWidth="1.8"><title>{`${labels[i]}: ${line[i].toLocaleString("uk-UA")} перегл.`}</title></circle>)}
        {labels.map((l, i) => ((i % Math.ceil(n / 10) === 0 && n - 1 - i >= Math.ceil(n / 10) / 2) || i === n - 1) && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#5b6470">{l}</text>)}
      </svg>
    </div>
  );
}

/** Крапкова/площинна лінія для однієї серії (напр. підписники). */
export function AreaChart({ labels, data, color = "#0b7a69", height = 180, unit = "" }: { labels: string[]; data: number[]; color?: string; height?: number; unit?: string }) {
  const W = 620, H = height, pl = 38, pr = 10, pt = 12, pb = 24;
  const iw = W - pl - pr, ih = H - pt - pb, n = data.length;
  const max = Math.max(1, ...data), min = Math.min(...data, max);
  const lo = min === max ? 0 : Math.max(0, min - (max - min) * 0.2);
  const x = (i: number) => pl + (i / Math.max(1, n - 1)) * iw;
  const y = (v: number) => pt + ih - ((v - lo) / (max - lo || 1)) * ih;
  const pts = data.map((v, i) => [x(i), y(v)] as [number, number]);
  const path = smooth(pts);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img">
      {[0, 0.5, 1].map((t) => <g key={t}><line x1={pl} x2={W - pr} y1={pt + ih - t * ih} y2={pt + ih - t * ih} stroke="#e3e8e5" strokeDasharray={t ? "3 5" : undefined} /><text x={pl - 8} y={pt + ih - t * ih + 3} textAnchor="end" fontSize="10" fill="#5b6470">{nf(Math.round(lo + (max - lo) * t))}</text></g>)}
      <path d={`${path} L${x(n - 1)},${pt + ih} L${x(0)},${pt + ih} Z`} fill={color} fillOpacity=".1" className="fade" />
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" className="draw" style={{ ["--len" as any]: 1400 }} />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r="2.6" fill="#fff" stroke={color} strokeWidth="1.8"><title>{`${labels[i]}: ${data[i].toLocaleString("uk-UA")}${unit}`}</title></circle>)}
      {labels.map((l, i) => ((i % Math.ceil(n / 8) === 0 && n - 1 - i >= Math.ceil(n / 8) / 2) || i === n - 1) && <text key={i} x={x(i)} y={H - 6} textAnchor="middle" fontSize="10" fill="#5b6470">{l}</text>)}
    </svg>
  );
}

/** Кільцева діаграма з легендою. */
export function Donut({ items, center, size = 168, stacked = false }: { items: { label: string; value: number; color: string }[]; center?: ReactNode; size?: number; stacked?: boolean }) {
  const total = items.reduce((s, i) => s + i.value, 0);
  const r = 62, c = 2 * Math.PI * r;
  let acc = 0;
  return (
    <div className={stacked ? "flex flex-col items-center gap-5" : "flex flex-wrap items-center gap-6"}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox="0 0 160 160" width={size} height={size} className="-rotate-90">
          <circle cx="80" cy="80" r={r} fill="none" stroke="#eef2f0" strokeWidth="16" />
          {total > 0 && items.filter((i) => i.value > 0).map((i) => {
            const len = (i.value / total) * c;
            const el = <circle key={i.label} cx="80" cy="80" r={r} fill="none" stroke={i.color} strokeWidth="16" strokeLinecap="butt"
              strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-acc} className="fade"><title>{`${i.label}: ${i.value}`}</title></circle>;
            acc += len; return el;
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{center ?? <><div className="text-2xl font-semibold tabular-nums">{nf(total)}</div><div className="text-[11px] text-muted">усього</div></>}</div>
      </div>
      <ul className={stacked ? "w-full space-y-2 text-sm" : "min-w-[140px] flex-1 space-y-2 text-sm"}>
        {items.map((i) => (
          <li key={i.label} className="flex items-center gap-2">
            <i className="h-2.5 w-2.5 rounded-full" style={{ background: i.color }} />
            <span className="flex-1 text-ink/80">{i.label}</span>
            <span className="tabular-nums font-medium">{nf(i.value)}</span>
            <span className="w-9 text-right text-xs text-muted tabular-nums">{total ? Math.round((i.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Горизонтальні смуги (рейтинги). */
export function HBars({ items, color }: { items: { label: ReactNode; value: number; sub?: string }[]; color?: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className="space-y-3.5">
      {items.map((i, idx) => (
        <li key={idx}>
          <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-medium">{i.label}</span>
            <span className="shrink-0 tabular-nums text-ink/80">{nf(i.value)}{i.sub && <span className="ml-1.5 text-xs text-muted">{i.sub}</span>}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[#eef2f0]">
            <div className="h-full rounded-full" style={{ width: `${(i.value / max) * 100}%`, background: color ?? PALETTE[0] }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Теплова карта «коли краще публікувати»: день тижня × година. */
export function Heatmap({ grid, label }: { grid: number[][]; label: string }) {
  const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
  const max = Math.max(1, ...grid.flat());
  return (
    <div className="overflow-x-auto">
      <div className="min-w-[560px]">
        <div className="ml-8 grid grid-cols-24 gap-[3px] text-[9px] text-muted" style={{ gridTemplateColumns: "repeat(24, minmax(0,1fr))" }}>
          {Array.from({ length: 24 }, (_, h) => <span key={h} className="text-center">{h % 3 === 0 ? h : ""}</span>)}
        </div>
        {grid.map((row, d) => (
          <div key={d} className="mt-[3px] flex items-center gap-2">
            <span className="w-6 text-[10px] text-muted">{days[d]}</span>
            <div className="grid flex-1 gap-[3px]" style={{ gridTemplateColumns: "repeat(24, minmax(0,1fr))" }}>
              {row.map((v, h) => (
                <div key={h} className="aspect-square rounded-[4px]" title={`${days[d]} ${String(h).padStart(2, "0")}:00 — ${v ? `${label}: ${v.toLocaleString("uk-UA")}` : "немає даних"}`}
                  style={{ background: v ? `rgba(11,122,105,${0.12 + (v / max) * 0.88})` : "#eef2f0" }} />
              ))}
            </div>
          </div>
        ))}
        <div className="ml-8 mt-3 flex items-center gap-2 text-[10px] text-muted">менше<span className="h-2 w-24 rounded-full" style={{ background: "linear-gradient(90deg, rgba(11,122,105,.12), rgba(11,122,105,1))" }} />більше</div>
      </div>
    </div>
  );
}
