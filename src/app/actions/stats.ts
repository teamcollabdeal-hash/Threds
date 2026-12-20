"use server";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { syncInsights } from "@/lib/maintenance";

/** Ручне оновлення статистики (перегляди, лайки, відповіді) без очікування cron. */
export async function refreshStats(): Promise<{ ok: boolean; error?: string }> {
  await requireRole("editor");
  try {
    await syncInsights();
  } catch (e) {
    return { ok: false, error: (e as Error).message };
  }
  for (const p of ["/", "/posts", "/analytics", "/replies"]) revalidatePath(p);
  return { ok: true };
}
