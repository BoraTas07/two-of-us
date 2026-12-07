import { sessionProfileId, allProfiles } from "@/lib/auth";
import { removeAppToken, saveAppToken } from "@/lib/fcm";

// Uygulamanın içindeki sayfa, giriş yapmış kişinin bildirim anahtarını buraya kaydeder
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const pid = await sessionProfileId();
  if (!(await allProfiles()).some((p) => p.id === pid)) return Response.json({ error: "Giriş yapmalısın." }, { status: 401 });
  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  if (!token) return Response.json({ error: "Anahtar yok." }, { status: 400 });
  await saveAppToken(pid!, token);
  return Response.json({ ok: true });
}

export async function DELETE(req: Request) {
  const { token } = (await req.json().catch(() => ({}))) as { token?: string };
  if (token) await removeAppToken(token);
  return Response.json({ ok: true });
}
