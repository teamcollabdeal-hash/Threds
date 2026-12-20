"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { LayoutDashboard, Users, FileText, CalendarDays, Megaphone, Upload, Network, ScrollText, Settings, BarChart3, MessageCircle, LogOut } from "lucide-react";

const groups = [
  { title: "Огляд", items: [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/analytics", label: "Analytics", icon: BarChart3 },
  ] },
  { title: "Контент", items: [
    { href: "/posts", label: "Posts", icon: FileText },
    { href: "/replies", label: "Відповіді", icon: MessageCircle },
    { href: "/scheduler", label: "Scheduler", icon: CalendarDays },
    { href: "/campaigns", label: "Campaigns", icon: Megaphone },
    { href: "/bulk", label: "Bulk Upload", icon: Upload },
  ] },
  { title: "Мережа", items: [
    { href: "/accounts", label: "Accounts", icon: Users },
    { href: "/network", label: "Network Settings", icon: Network },
    { href: "/logs", label: "Logs", icon: ScrollText },
    { href: "/settings", label: "Settings", icon: Settings },
  ] },
];
const flat = groups.flatMap((g) => g.items);

export function Sidebar({ email, role }: { email: string; role: string }) {
  const path = usePathname();
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <>
      <aside className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-0 flex h-screen flex-col border-r border-line bg-white">
          <div className="px-5 pb-4 pt-6 text-[16px] font-bold tracking-tight">MultiThreads</div>
          <nav className="flex-1 space-y-4 overflow-y-auto px-3 pb-4">
            {groups.map((g) => (
              <div key={g.title}>
                <div className="px-2 pb-1 text-[11px] font-medium text-muted">{g.title}</div>
                <div className="space-y-0.5">
                  {g.items.map(({ href, label, icon: Icon }) => (
                    <Link key={href} href={href} className={clsx("flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition",
                      isActive(href) ? "bg-tint font-bold text-accent-dark" : "text-muted hover:bg-canvas hover:text-ink")}>
                      <Icon size={16} strokeWidth={1.9} />{label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </nav>
          <div className="flex items-center gap-2.5 border-t border-line px-4 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint text-xs font-bold text-accent-dark">{(email[0] ?? "?").toUpperCase()}</div>
            <div className="min-w-0 flex-1 text-xs"><div className="truncate font-medium">{email}</div><div className="capitalize text-muted">{role}</div></div>
            <form action="/auth/signout" method="post"><button title="Вийти" className="rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"><LogOut size={16} /></button></form>
          </div>
        </div>
      </aside>

      <div className="sticky top-0 z-20 border-b border-line bg-white lg:hidden">
        <div className="px-4 pt-3 font-bold">MultiThreads</div>
        <nav className="flex gap-1 overflow-x-auto px-3 py-2.5">
          {flat.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={clsx("flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs", isActive(href) ? "bg-tint font-bold text-accent-dark" : "bg-canvas text-muted")}><Icon size={14} />{label}</Link>
          ))}
        </nav>
      </div>
    </>
  );
}
