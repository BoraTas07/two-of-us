import { androidConfig } from "@/lib/fcm";

// Android uygulaması açılışta Firebase ayarlarını buradan alır (herkese açık bilgiler).
// Böylece Firebase sonradan kurulsa bile uygulamayı yeniden yüklemek gerekmez.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json({ firebase: androidConfig() }, { headers: { "Cache-Control": "no-store" } });
}
