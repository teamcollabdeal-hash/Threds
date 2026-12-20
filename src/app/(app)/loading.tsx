export default function Loading() {
  const sk = "animate-pulse rounded-xl border border-line bg-white";
  return (
    <div className="space-y-5">
      <div className="h-9 w-56 animate-pulse rounded-xl bg-white/70" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className={`h-[104px] ${sk}`} />)}
      </div>
      <div className="grid gap-5 lg:grid-cols-3"><div className={`h-80 lg:col-span-2 ${sk}`} /><div className={`h-80 ${sk}`} /></div>
    </div>
  );
}
