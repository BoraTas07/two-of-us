import "server-only";
import { sql } from "./db";
import { completeTask, getTask, occFor, relevantTo, setCount, undoCompletion, type CompleteResult } from "./game";
import { isDueOn } from "./recurrence";
import { todayStr } from "./time";
import type { Profile } from "./types";

// Sayaçlı görevler (ör. günde 8 bardak su): her dokunuşta bir bardak dolar; hepsi dolunca görev
// tamamlanır (havuçlar o zaman gelir). Son bardağı boşaltmak tamamlamayı geri alır.

export async function countOf(taskId: number, occ: string): Promise<number> {
  const [r] = await sql<{ count: number }[]>`select count from task_counts where task_id = ${taskId} and occ_date = ${occ}`;
  return r?.count ?? 0;
}

export async function addGlass(me: Profile, taskId: number): Promise<{ count: number; result?: CompleteResult } | { error: string }> {
  const today = todayStr();
  const task = await getTask(taskId);
  if (!task || task.archived || task.target_count <= 1) return { error: "Görev bulunamadı." };
  if (task.private && task.creator_id !== me.id) return { error: "Görev bulunamadı." };
  if (!relevantTo(task, me.id, today) || !isDueOn(task, today)) return { error: "Bu görev bugün senin değil." };
  const occ = occFor(task, today);
  const current = await countOf(task.id, occ);
  if (current >= task.target_count) return { count: current };
  const next = current + 1;
  if (next >= task.target_count) {
    const result = await completeTask(me, task.id);
    return { count: task.target_count, result };
  }
  await setCount(task.id, occ, next);
  return { count: next };
}

export async function removeGlass(me: Profile, taskId: number): Promise<{ count: number } | { error: string }> {
  const today = todayStr();
  const task = await getTask(taskId);
  if (!task || task.archived || task.target_count <= 1) return { error: "Görev bulunamadı." };
  if (!relevantTo(task, me.id, today)) return { error: "Bu görev bugün senin değil." };
  const occ = occFor(task, today);
  const current = await countOf(task.id, occ);
  if (current <= 0) return { count: 0 };
  if (current >= task.target_count) {
    const [done] = await sql<{ profile_id: number }[]>`
      select profile_id from completions where task_id = ${task.id} and occ_date = ${occ}`;
    if (done && done.profile_id !== me.id) return { error: "Bunu partnerin tamamladı." };
    if (done) await undoCompletion(me, task.id); // sayacı da bir eksiğe çeker
    else await setCount(task.id, occ, current - 1);
    return { count: current - 1 };
  }
  await setCount(task.id, occ, current - 1);
  return { count: current - 1 };
}
