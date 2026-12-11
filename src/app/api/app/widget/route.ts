import { allProfiles, sessionProfileId, widgetToken } from "@/lib/auth";
import { originOf } from "@/lib/widget";

// Uygulamanın içindeki sayfa, giriş yapmış kişinin widget bağlantısını buradan alıp
// telefondaki widget'a verir; widget'ı elle bağlamaya gerek kalmaz.
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const pid = await sessionProfileId();
  if (!(await allProfiles()).some((p) => p.id === pid)) return Response.json({ error: "Giriş yapmalısın." }, { status: 401 });
  return Response.json({ url: `${originOf(req)}/api/widget?t=${encodeURIComponent(await widgetToken(pid!))}` });
}
