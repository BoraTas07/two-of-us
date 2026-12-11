"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Profil → Bildirimler: Android uygulamasının anında bildirimleri için Firebase dosyalarını yükleme */
export default function FirebaseSetup({
  configured,
  projectId,
  devices,
}: {
  configured: boolean;
  projectId: string | null;
  devices: { name: string; n: number }[];
}) {
  const router = useRouter();
  const google = useRef<HTMLInputElement>(null);
  const account = useRef<HTMLInputElement>(null);
  const [names, setNames] = useState<{ google?: string; account?: string }>({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [open, setOpen] = useState(!configured);

  async function upload() {
    const g = google.current?.files?.[0];
    const a = account.current?.files?.[0];
    if (!g || !a) return setMsg({ ok: false, text: "İki dosyayı da seç." });
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("google", g);
    fd.append("account", a);
    try {
      const res = await fetch("/api/app/firebase", { method: "POST", body: fd });
      const r = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(r.error ?? "Kaydedilemedi");
      setMsg({ ok: true, text: "Kuruldu ✓ Telefonda Two Of Us uygulamasını bir kez kapatıp aç; bildirimler gelmeye başlayacak." });
      setOpen(false);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
    setBusy(false);
  }

  const fileRow = (key: "google" | "account", ref: React.RefObject<HTMLInputElement | null>, label: string, hint: string) => (
    <div className="rounded-xl bg-bg p-3">
      <div className="text-sm font-black">{label}</div>
      <div className="text-xs text-muted">{hint}</div>
      <input
        ref={ref}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(e) => setNames((n) => ({ ...n, [key]: e.target.files?.[0]?.name }))}
      />
      <button type="button" className="btn mt-2 w-full bg-surface py-2 text-sm text-ink" onClick={() => ref.current?.click()}>
        {names[key] ? `📄 ${names[key]}` : "Dosya seç"}
      </button>
    </div>
  );

  return (
    <div className="mt-3 rounded-2xl border border-line p-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="font-black">🤖 Android uygulaması bildirimleri</div>
          <div className="text-xs text-muted">
            {configured ? `Kurulu ✓ · Firebase projesi: ${projectId}` : "Kurulmadı: uygulamaya bildirim gitmiyor"}
          </div>
        </div>
        {configured && (
          <button className="text-xs font-semibold text-brand" onClick={() => setOpen((o) => !o)}>
            {open ? "Gizle" : "Değiştir"}
          </button>
        )}
      </div>
      {configured && devices.length > 0 && (
        <p className="mt-2 text-xs text-muted">Bağlı cihazlar: {devices.map((d) => `${d.name} (${d.n})`).join(", ")}</p>
      )}
      {open && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-muted">
            Firebase&apos;den indirdiğin iki dosyayı seç. Dosyalar doğrulanır ve hemen devreye girer; Vercel&apos;de bir şey
            yapman gerekmez.
          </p>
          {fileRow("google", google, "1. google-services.json", "Android uygulamasını eklerken indirdiğin dosya")}
          {fileRow("account", account, "2. Servis hesabı anahtarı (.json)", "Ayarlar → Hizmet hesapları → yeni özel anahtar")}
          <button className="btn w-full bg-brand text-on-brand" disabled={busy} onClick={upload}>
            {busy ? "Kontrol ediliyor..." : "Yükle ve kur"}
          </button>
        </div>
      )}
      {msg && <p className={`mt-2 text-sm font-semibold break-words ${msg.ok ? "text-sage-ink" : "text-danger"}`}>{msg.text}</p>}
    </div>
  );
}
