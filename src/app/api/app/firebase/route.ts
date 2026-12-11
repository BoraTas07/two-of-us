import { allProfiles, sessionProfileId } from "@/lib/auth";
import { saveFirebaseFiles } from "@/lib/fcm";

// Profil → Bildirimler: Firebase'den indirilen iki dosya buraya yüklenir (multipart: google, account)
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const pid = await sessionProfileId();
  if (!(await allProfiles()).some((p) => p.id === pid)) return Response.json({ error: "Giriş yapmalısın." }, { status: 401 });
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return Response.json({ error: "Geçersiz istek." }, { status: 400 });
  }
  const read = async (k: string) => {
    const f = form.get(k);
    return f instanceof File && f.size > 0 && f.size < 200_000 ? await f.text() : "";
  };
  const [google, account] = await Promise.all([read("google"), read("account")]);
  if (!google || !account) return Response.json({ error: "İki dosyayı da seç." }, { status: 400 });
  const err = await saveFirebaseFiles(google, account);
  if (err) return Response.json({ error: err }, { status: 400 });
  return Response.json({ ok: true });
}
