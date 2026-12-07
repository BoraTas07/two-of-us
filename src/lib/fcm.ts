import "server-only";
import { createSign } from "node:crypto";
import { sql } from "./db";
import type { PushMessage } from "./push";

// Android uygulamasına Firebase Cloud Messaging (HTTP v1) ile bildirim.
// Ayarlar Vercel ortam değişkenlerinden okunur:
//   FIREBASE_SERVICE_ACCOUNT  → Firebase'den indirilen servis hesabı JSON'u (gizli)
//   FIREBASE_GOOGLE_SERVICES  → Android uygulaması için indirilen google-services.json (gizli değil)
// Biri eksikse uygulama bildirimleri sessizce atlanır, web bildirimleri çalışmaya devam eder.

const PACKAGE = "app.twoofus.widget";

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

function serviceAccount(): ServiceAccount | null {
  try {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
    if (!raw) return null;
    const sa = JSON.parse(raw) as ServiceAccount;
    return sa.project_id && sa.client_email && sa.private_key ? { ...sa, private_key: sa.private_key.replace(/\\n/g, "\n") } : null;
  } catch {
    return null;
  }
}

/** Uygulamanın Firebase'i başlatmak için ihtiyaç duyduğu herkese açık ayarlar */
export function androidConfig(): { apiKey: string; appId: string; projectId: string; senderId: string } | null {
  try {
    const raw = process.env.FIREBASE_GOOGLE_SERVICES;
    if (!raw) return null;
    const j = JSON.parse(raw);
    const client = (j.client ?? []).find(
      (c: { client_info?: { android_client_info?: { package_name?: string } } }) =>
        c.client_info?.android_client_info?.package_name === PACKAGE,
    ) ?? j.client?.[0];
    const apiKey = client?.api_key?.[0]?.current_key;
    const appId = client?.client_info?.mobilesdk_app_id;
    const projectId = j.project_info?.project_id;
    const senderId = j.project_info?.project_number;
    return apiKey && appId && projectId && senderId ? { apiKey, appId, projectId, senderId } : null;
  } catch {
    return null;
  }
}

let cached: { token: string; exp: number } | null = null;

async function accessToken(sa: ServiceAccount): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  const now = Math.floor(Date.now() / 1000);
  const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const unsigned = `${b64({ alg: "RS256", typ: "JWT" })}.${b64({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/firebase.messaging",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  })}`;
  const sig = createSign("RSA-SHA256").update(unsigned).sign(sa.private_key).toString("base64url");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${unsigned}.${sig}` }),
  });
  const j = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!j.access_token) throw new Error(`Firebase yetkisi alınamadı: ${j.error ?? res.status}`);
  cached = { token: j.access_token, exp: Date.now() + (j.expires_in ?? 3600) * 1000 };
  return j.access_token;
}

export async function saveAppToken(profileId: number, token: string): Promise<void> {
  if (!/^[\w:\-.]{20,4096}$/.test(token)) return;
  await sql`insert into app_tokens (token, profile_id) values (${token}, ${profileId})
            on conflict (token) do update set profile_id = excluded.profile_id, updated_at = now()`;
}

export async function removeAppToken(token: string): Promise<void> {
  await sql`delete from app_tokens where token = ${token}`;
}

/** Kişinin uygulama yüklü cihazlarına bildirim gönderir; gönderilen cihaz sayısını döner */
export async function sendFcm(profileId: number, msg: PushMessage): Promise<number> {
  const sa = serviceAccount();
  if (!sa) return 0;
  const tokens = await sql<{ token: string }[]>`select token from app_tokens where profile_id = ${profileId}`;
  if (!tokens.length) return 0;
  let auth: string;
  try {
    auth = await accessToken(sa);
  } catch (e) {
    console.error((e as Error).message);
    return 0;
  }
  // Sadece "data" mesajı: bildirimi uygulama kendisi gösterir (butonlar ve dokununca açılacak sayfa için)
  const data: Record<string, string> = {
    title: msg.title,
    body: msg.body,
    url: msg.url ?? "/",
    tag: msg.tag ?? "",
    actions: JSON.stringify(msg.actions ?? []),
    token: msg.token ?? "",
  };
  let sent = 0;
  await Promise.all(
    tokens.map(async ({ token }) => {
      const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
        method: "POST",
        headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
        body: JSON.stringify({ message: { token, data, android: { priority: "HIGH", ttl: "43200s" } } }),
      });
      if (res.ok) {
        sent++;
        return;
      }
      const err = await res.text();
      // Uygulama silinmiş ya da anahtar yenilenmiş: kaydı temizle
      if (res.status === 404 || /UNREGISTERED|registration-token-not-registered/.test(err)) await removeAppToken(token);
      else console.error("Uygulama bildirimi gönderilemedi:", res.status, err.slice(0, 300));
    }),
  );
  return sent;
}
