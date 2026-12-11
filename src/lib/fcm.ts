import "server-only";
import { createSign } from "node:crypto";
import { getConfig, setConfig, sql } from "./db";
import type { PushMessage } from "./push";

// Android uygulamasına Firebase Cloud Messaging (HTTP v1) ile bildirim.
// Ayarlar Profil → Bildirimler'den yüklenen iki dosyadan gelir (veritabanında saklanır):
//   servis hesabı JSON'u (gizli) ve Android uygulamasının google-services.json'u (gizli değil).
// İstenirse Vercel ortam değişkenleri de kullanılabilir (FIREBASE_SERVICE_ACCOUNT, FIREBASE_GOOGLE_SERVICES).
// Biri eksikse uygulama bildirimleri sessizce atlanır, web bildirimleri çalışmaya devam eder.

const PACKAGE = "app.twoofus.widget";

type ServiceAccount = { project_id: string; client_email: string; private_key: string };

export function parseServiceAccount(raw: string | null | undefined): ServiceAccount | null {
  try {
    if (!raw) return null;
    const sa = JSON.parse(raw) as ServiceAccount;
    return sa.project_id && sa.client_email && sa.private_key ? { ...sa, private_key: sa.private_key.replace(/\\n/g, "\n") } : null;
  } catch {
    return null;
  }
}

async function serviceAccount(): Promise<ServiceAccount | null> {
  return parseServiceAccount(process.env.FIREBASE_SERVICE_ACCOUNT || (await getConfig("firebase_service_account")));
}

export type AndroidConfig = { apiKey: string; appId: string; projectId: string; senderId: string };

/** Uygulamanın Firebase'i başlatmak için ihtiyaç duyduğu herkese açık ayarlar */
export async function androidConfig(): Promise<AndroidConfig | null> {
  return parseGoogleServices(process.env.FIREBASE_GOOGLE_SERVICES || (await getConfig("firebase_google_services")));
}

/** google-services.json → uygulamanın ihtiyaç duyduğu ayarlar (bu paket adı yoksa null) */
export function parseGoogleServices(raw: string | null | undefined): AndroidConfig | null {
  try {
    if (!raw) return null;
    const j = JSON.parse(raw);
    const client = (j.client ?? []).find(
      (c: { client_info?: { android_client_info?: { package_name?: string } } }) =>
        c.client_info?.android_client_info?.package_name === PACKAGE,
    );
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
  const sa = await serviceAccount();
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

export type FirebaseStatus = { configured: boolean; projectId: string | null; devices: { profile_id: number; n: number }[] };

export async function firebaseStatus(): Promise<FirebaseStatus> {
  const [cfg, sa] = await Promise.all([androidConfig(), serviceAccount()]);
  const devices = await sql<{ profile_id: number; n: number }[]>`
    select profile_id, count(*)::int as n from app_tokens group by profile_id`;
  return { configured: !!cfg && !!sa, projectId: cfg?.projectId ?? sa?.project_id ?? null, devices };
}

/**
 * Profil'den yüklenen iki dosyayı doğrular, Firebase'e bağlanmayı dener ve kaydeder.
 * Hata varsa kullanıcıya anlaşılır bir mesaj döner.
 */
export async function saveFirebaseFiles(googleServices: string, serviceAccountJson: string): Promise<string | null> {
  const cfg = parseGoogleServices(googleServices);
  if (!cfg) {
    try {
      JSON.parse(googleServices);
    } catch {
      return "İlk dosya okunamadı. Firebase'den indirdiğin google-services.json dosyasını seç.";
    }
    return `google-services.json dosyasında "${PACKAGE}" paket adlı Android uygulaması yok. Firebase'de Android uygulamasını bu paket adıyla eklemelisin.`;
  }
  const sa = parseServiceAccount(serviceAccountJson);
  if (!sa) return "İkinci dosya bir servis hesabı anahtarı değil. Proje ayarları → Hizmet hesapları'ndan oluşturduğun .json dosyasını seç.";
  if (sa.project_id !== cfg.projectId)
    return `İki dosya farklı Firebase projelerine ait (${cfg.projectId} ve ${sa.project_id}). İkisini de aynı projeden indir.`;
  let auth: string;
  try {
    cached = null;
    auth = await accessToken(sa);
  } catch (e) {
    return `Dosyalar doğru görünüyor ama Firebase bağlantıyı kabul etmedi: ${(e as Error).message}`;
  }
  // Bildirim servisi (Cloud Messaging API V1) açık mı? Sahte bir anahtarla "deneme" gönderimi:
  // servis açıksa "geçersiz anahtar" der, kapalıysa "servis devre dışı" der.
  try {
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify({ validate_only: true, message: { token: "deneme", data: { a: "b" } } }),
    });
    const text = await res.text();
    if (res.status === 403 || /SERVICE_DISABLED|has not been used|is disabled/.test(text)) {
      const url = text.match(/https:\/\/console\.developers\.google\.com\/apis\/api\/fcm\.googleapis\.com[^"\s]*/)?.[0]
        ?? `https://console.cloud.google.com/apis/library/fcm.googleapis.com?project=${sa.project_id}`;
      return `Dosyalar doğru, ama projende bildirim servisi (Firebase Cloud Messaging API) kapalı. Şu bağlantıyı aç, "Etkinleştir" (Enable) düğmesine bas, birkaç dakika bekleyip dosyaları tekrar yükle: ${url}`;
    }
  } catch {
    // ağ sorunu: kaydı engelleme
  }
  await setConfig("firebase_google_services", googleServices);
  await setConfig("firebase_service_account", serviceAccountJson);
  return null;
}
