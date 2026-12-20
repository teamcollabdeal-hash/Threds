import { Sidebar } from "@/components/Sidebar";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requireUser();
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <Sidebar email={s.user.email ?? ""} role={s.role} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8"><div className="mx-auto max-w-[1320px]">{children}</div></main>
    </div>
  );
}
