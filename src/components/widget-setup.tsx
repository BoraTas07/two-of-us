"use client";

import { useEffect, useState, useTransition } from "react";
import { renewWidgetAction } from "@/app/actions";

type Platform = "ios" | "android" | "other";

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2">
      <span className="chip mt-0.5 shrink-0 bg-brand text-on-brand">{n}</span>
      <span>{children}</span>
    </li>
  );
}

function CopyButton({ text, label, done }: { text: string; label: string; done: string }) {
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className="btn w-full bg-brand text-on-brand"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 2500);
        } catch {
          alert("Kopyalanamadı. Tarayıcı izin vermedi; tekrar dene.");
        }
      }}
    >
      {ok ? done : label}
    </button>
  );
}

function IosSteps({ script }: { script: string }) {
  return (
    <ol className="space-y-2.5 text-sm font-semibold">
      <Step n={1}>
        App Store&apos;dan ücretsiz <b>Scriptable</b> uygulamasını indir.
      </Step>
      <Step n={2}>
        Aşağıdaki butonla script&apos;i kopyala.
        <div className="mt-2">
          <CopyButton text={script} label="📋 Script'i kopyala" done="✓ Kopyalandı" />
        </div>
      </Step>
      <Step n={3}>
        Scriptable&apos;ı aç, sağ üstteki <b>+</b>&apos;ya dokun, kopyaladığını yapıştır. Üstteki başlığa dokunup adını{" "}
        <b>Two Of Us</b> yap ve <b>Done</b> de.
      </Step>
      <Step n={4}>
        Ana ekranda boş bir yere uzun bas → sol üstte <b>+</b> → <b>Scriptable</b> → boyut seç (orta boy önerilir) →{" "}
        <b>Widget Ekle</b>.
      </Step>
      <Step n={5}>
        Eklenen widget&apos;a uzun bas → <b>Widget&apos;ı Düzenle</b> → <b>Script</b>: Two Of Us. When Interacting:{" "}
        <b>Open URL</b> seçersen dokununca uygulama açılır.
      </Step>
    </ol>
  );
}

function AndroidSteps() {
  return (
    <ol className="space-y-2.5 text-sm font-semibold">
      <Step n={1}>
        Two Of Us Android uygulamasını indir ve kur. Widget uygulamanın içinde; uygulamaya giriş yapınca
        kendiliğinden hesabına bağlanır.
        <a href="/two-of-us.apk" download className="btn mt-2 w-full bg-brand text-on-brand">
          ⬇️ Two Of Us uygulamasını indir (APK)
        </a>
      </Step>
      <Step n={2}>
        Ana ekranda boş bir yere uzun bas → <b>Widget&apos;lar</b> → <b>Two Of Us</b> → ana ekrana sürükle.
      </Step>
    </ol>
  );
}

type NativeApp = {
  connectWidget?: (url: string) => void;
  widgetOnHome?: () => boolean;
  addWidgetToHome?: () => boolean;
};

/** Uygulamanın içindeyken: widget zaten bağlı; tek dokunuşla ana ekrana eklenir. */
function InApp({ dataUrl }: { dataUrl: string }) {
  const [app, setApp] = useState<NativeApp | null>(null);
  const [onHome, setOnHome] = useState(false);
  useEffect(() => {
    const a = (window as unknown as { TwoOfUsApp?: NativeApp }).TwoOfUsApp ?? null;
    try {
      a?.connectWidget?.(dataUrl);
    } catch {}
    const check = () => {
      try {
        setOnHome(!!a?.widgetOnHome?.());
      } catch {}
    };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setApp(a);
    check();
    // Ana ekrana eklendikten sonra uygulamaya dönülünce durumu tazele
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, [dataUrl]);

  // Eski uygulama sürümü (kendiliğinden bağlanamıyor): bağlama butonu
  if (!app?.connectWidget)
    return (
      <div className="space-y-2 text-sm font-semibold">
        <p className="text-muted">
          Ana ekranında bugünkü görevlerin, serin, havucun ve partnerinin durumu görünsün.
        </p>
        <a href={`twoofus://baglan?u=${encodeURIComponent(dataUrl)}`} className="btn w-full bg-brand text-on-brand">
          🔗 Widget&apos;ı hesabıma bağla
        </a>
        <p className="text-xs text-muted">
          Sonra ana ekranda boş bir yere uzun bas → <b>Widget&apos;lar</b> → <b>Two Of Us</b>.
        </p>
      </div>
    );

  return (
    <div className="space-y-2 text-sm font-semibold">
      <p className="text-muted">
        Ana ekranında bugünkü görevlerin, serin, havucun ve partnerinin durumu görünsün. Dokununca uygulama açılır.
      </p>
      {onHome ? (
        <p className="rounded-2xl bg-surface px-3 py-2.5">✅ Widget ana ekranında ve hesabına bağlı.</p>
      ) : (
        <>
          <p className="rounded-2xl bg-surface px-3 py-2.5">✅ Widget hesabına bağlı, ana ekrana eklemen yeterli.</p>
          <button
            type="button"
            className="btn w-full bg-brand text-on-brand"
            onClick={() => {
              let ok = false;
              try {
                ok = !!app.addWidgetToHome?.();
              } catch {}
              if (!ok) alert("Telefonun bunu desteklemiyor. Ana ekranda boş bir yere uzun bas → Widget'lar → Two Of Us.");
            }}
          >
            ➕ Ana ekrana ekle
          </button>
          <p className="text-xs text-muted">
            Olmazsa: ana ekranda boş bir yere uzun bas → <b>Widget&apos;lar</b> → <b>Two Of Us</b>.
          </p>
        </>
      )}
    </div>
  );
}

export default function WidgetSetup({ dataUrl, script, inApp }: { dataUrl: string; script: string; inApp?: boolean }) {
  const [platform, setPlatform] = useState<Platform>("other");
  const [busy, start] = useTransition();
  useEffect(() => {
    const ua = navigator.userAgent;
    // Tarayıcıya göre ilgili talimat önce gösterilir
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPlatform(/iPhone|iPad|iPod/.test(ua) ? "ios" : /Android/.test(ua) ? "android" : "other");
  }, []);

  if (inApp) return <InApp dataUrl={dataUrl} />;

  const ios = (
    <details open={platform === "ios"} className="group">
      <summary className="cursor-pointer list-none py-2 font-black">📱 iPhone</summary>
      <IosSteps script={script} />
    </details>
  );
  const android = (
    <details open={platform === "android"} className="group">
      <summary className="cursor-pointer list-none py-2 font-black">🤖 Android</summary>
      <AndroidSteps />
    </details>
  );

  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold text-muted">
        Ana ekranında bugünkü görevlerin, serin, havucun ve partnerinin durumu görünsün. Widget&apos;a dokununca
        uygulama açılır; görevleri yine uygulamadan işaretlersin.
      </p>
      <div className="divide-y divide-line">
        {platform === "android" ? (
          <>
            {android}
            {ios}
          </>
        ) : (
          <>
            {ios}
            {android}
          </>
        )}
      </div>
      <button
        type="button"
        className="btn mt-2 w-full bg-surface text-sm text-muted"
        disabled={busy}
        onClick={() => {
          if (!confirm("Widget bağlantısı yenilensin mi? Kurulu widget'lar çalışmaz olur, yeniden bağlaman gerekir."))
            return;
          start(async () => void (await renewWidgetAction()));
        }}
      >
        🔄 Bağlantıyı yenile
      </button>
      <p className="text-xs font-semibold text-muted">
        Bu bağlantı sana özel; paylaşırsan başkası bugünkü özetini görebilir. Öyle olursa yenile.
      </p>
    </div>
  );
}
