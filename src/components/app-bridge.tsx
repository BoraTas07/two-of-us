"use client";

import { useEffect } from "react";

type NativeApp = {
  getFcmToken?: () => string;
  setThemeColor?: (head: string, bg: string) => void;
  connectWidget?: (url: string) => void;
};

/**
 * Android uygulamasının içindeyken: uygulamanın bildirim anahtarını giriş yapmış kişiye kaydeder
 * telefonun üst çubuğunu temanın rengine boyar ve ana ekran widget'ını hesaba bağlar.
 * Tarayıcıda hiçbir şey yapmaz.
 */
export default function AppBridge({ profileId, themeColor, bgColor }: { profileId: number; themeColor: string; bgColor: string }) {
  useEffect(() => {
    const app = (window as unknown as { TwoOfUsApp?: NativeApp }).TwoOfUsApp;
    if (!app) return;
    try {
      app.setThemeColor?.(themeColor, bgColor);
    } catch {}
    const send = async (token: string | undefined | null) => {
      if (!token) return;
      const key = `fcm:${profileId}`;
      try {
        if (localStorage.getItem(key) === token) return;
      } catch {}
      const r = await fetch("/api/app/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      }).catch(() => null);
      if (r?.ok)
        try {
          localStorage.setItem(key, token);
        } catch {}
    };
    send(app.getFcmToken?.());
    if (app.connectWidget)
      fetch("/api/app/widget")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { url?: string } | null) => d?.url && app.connectWidget?.(d.url))
        .catch(() => {});
    const onToken = (e: Event) => send((e as CustomEvent<string>).detail);
    window.addEventListener("twoofus-token", onToken);
    return () => window.removeEventListener("twoofus-token", onToken);
  }, [profileId, themeColor, bgColor]);
  return null;
}
