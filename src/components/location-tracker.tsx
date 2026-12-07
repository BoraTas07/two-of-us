"use client";

import { useEffect } from "react";
import { updateLocationAction } from "@/app/actions";

/** Tarayıcıdan tek seferlik konum al */
export function currentPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      maximumAge: 60_000,
      timeout: 20_000,
    }),
  );
}

export async function pushLocation(): Promise<{ error?: string }> {
  const p = await currentPosition();
  const r = await updateLocationAction(p.coords.latitude, p.coords.longitude, p.coords.accuracy ?? null);
  return "error" in r ? { error: r.error } : {};
}

/** İki nokta arası mesafe (metre) */
function meters(a: GeolocationCoordinates, b: GeolocationCoordinates): number {
  const R = 6371000;
  const toR = (x: number) => (x * Math.PI) / 180;
  const dLat = toR(b.latitude - a.latitude);
  const dLng = toR(b.longitude - a.longitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.latitude)) * Math.cos(toR(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Canlı konum: paylaşım açıksa ve uygulama açıkken telefonun konumunu sürekli izler.
 * Hareket ettikçe en sık 5 saniyede bir, dururken 30 saniyede bir sunucuya gönderir.
 * Uygulama arka plana geçince izleme durur (tarayıcılar arka planda konuma izin vermez).
 * İzin penceresini kendiliğinden açmaz; izin daha önce verilmişse çalışır.
 */
export default function LocationTracker({ sharing }: { sharing: boolean }) {
  useEffect(() => {
    if (!sharing || !("geolocation" in navigator)) return;
    let watch: number | null = null;
    let lastSent = 0;
    let lastCoords: GeolocationCoordinates | null = null;
    let stopped = false;

    async function allowed(): Promise<boolean> {
      try {
        const st = await navigator.permissions?.query({ name: "geolocation" as PermissionName });
        return st ? st.state === "granted" : false;
      } catch {
        return false;
      }
    }

    function send(c: GeolocationCoordinates) {
      const now = Date.now();
      const moved = lastCoords ? meters(lastCoords, c) : Infinity;
      if (now - lastSent < 5000) return;
      if (moved < 8 && now - lastSent < 30000) return;
      lastSent = now;
      lastCoords = c;
      updateLocationAction(c.latitude, c.longitude, c.accuracy ?? null).catch(() => {});
    }

    async function start() {
      if (stopped || watch !== null || document.visibilityState !== "visible") return;
      if (!(await allowed())) return;
      watch = navigator.geolocation.watchPosition((p) => send(p.coords), () => {}, {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 30000,
      });
    }
    function stop() {
      if (watch !== null) navigator.geolocation.clearWatch(watch);
      watch = null;
    }
    // Dururken de "hâlâ burada" bilgisi gitsin
    const keepAlive = setInterval(() => {
      if (lastCoords && Date.now() - lastSent > 30000) {
        lastSent = 0;
        send(lastCoords);
      }
    }, 30000);

    start();
    const onVis = () => (document.visibilityState === "visible" ? start() : stop());
    document.addEventListener("visibilitychange", onVis);
    return () => {
      stopped = true;
      stop();
      clearInterval(keepAlive);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [sharing]);
  return null;
}
