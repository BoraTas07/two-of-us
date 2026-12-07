"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";

export type MapPerson = {
  name: string;
  emoji: string;
  color: string;
  lat: number;
  lng: number;
  accuracy: number | null;
};

/** Kullanıcıdan gelen metni HTML içine güvenle koymak için */
function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type L = typeof import("leaflet");

/** İkinizi aynı haritada gösterir (OpenStreetMap). Harita bir kez kurulur; konumlar değiştikçe işaretçiler kayar. */
export default function LocationMap({ people }: { people: MapPerson[] }) {
  const el = useRef<HTMLDivElement>(null);
  const mapRef = useRef<{ L: L; map: import("leaflet").Map; markers: Map<string, { m: import("leaflet").Marker; c: import("leaflet").Circle }>; fitted: boolean } | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current) return;
      const map = L.map(el.current, { zoomControl: true, attributionControl: true });
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map);
      map.setView([39.0, 35.0], 5);
      mapRef.current = { L, map, markers: new Map(), fitted: false };
      setReady(true);
    })();
    return () => {
      cancelled = true;
      mapRef.current?.map.remove();
      mapRef.current = null;
    };
  }, []);

  const key = JSON.stringify(people);
  useEffect(() => {
    const st = mapRef.current;
    if (!st) return;
    const { L, map, markers } = st;
    const seen = new Set<string>();
    for (const p of people) {
      seen.add(p.name);
      const color = /^#[0-9a-f]{6}$/i.test(p.color) ? p.color : "#a65d3c";
      const radius = p.accuracy && p.accuracy > 15 && p.accuracy < 5000 ? p.accuracy : 0;
      const cur = markers.get(p.name);
      if (cur) {
        cur.m.setLatLng([p.lat, p.lng]);
        cur.c.setLatLng([p.lat, p.lng]).setRadius(radius);
      } else {
        const icon = L.divIcon({
          className: "",
          html: `<div style="width:44px;height:44px;border-radius:9999px;background:#fffcf7;border:3px solid ${color};display:flex;align-items:center;justify-content:center;font-size:24px;box-shadow:0 3px 10px rgba(0,0,0,.25);transition:transform .3s">${esc(p.emoji)}</div>`,
          iconSize: [44, 44],
          iconAnchor: [22, 22],
        });
        const m = L.marker([p.lat, p.lng], { icon, title: p.name }).addTo(map).bindTooltip(esc(p.name), { direction: "top", offset: [0, -22] });
        const c = L.circle([p.lat, p.lng], { radius, color, weight: 1, fillOpacity: 0.08 }).addTo(map);
        markers.set(p.name, { m, c });
      }
    }
    for (const [name, v] of markers) if (!seen.has(name)) { v.m.remove(); v.c.remove(); markers.delete(name); }
    // İlk konumlar gelince ikinizi de gösterecek şekilde yakınlaş; sonra kullanıcının yakınlaştırmasına dokunma
    if (!st.fitted && people.length) {
      const pts = people.map((p) => [p.lat, p.lng] as [number, number]);
      if (pts.length >= 2) map.fitBounds(L.latLngBounds(pts), { padding: [50, 50], maxZoom: 16 });
      else map.setView(pts[0], 15);
      st.fitted = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  // isolate: Leaflet katmanları sabit başlık/alt menünün üstüne çıkmasın
  return <div ref={el} className="relative isolate z-0 h-80 w-full overflow-hidden rounded-2xl" role="img" aria-label="Konum haritası" />;
}
