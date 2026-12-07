import Hero from "@/components/hero";
import { requireUser } from "@/lib/auth";
import { locationOf, sharingOf } from "@/lib/location";
import { colorOf } from "@/lib/types";
import LiveLocation from "@/components/live-location";
import { RequestButton, SharingCard } from "@/components/location-controls";

export const metadata = { title: "Konum — Two Of Us" };

function ago(iso: string): string {
  const min = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (min < 1) return "az önce";
  if (min < 60) return `${min} dk önce`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} saat önce`;
  return `${Math.round(h / 24)} gün önce`;
}

function olderThan(iso: string, minutes: number): boolean {
  return Date.now() - new Date(iso).getTime() > minutes * 60 * 1000;
}

export default async function LocationPage() {
  const { me, partner } = await requireUser();
  const [mySharing, partnerSharing, myLoc, partnerLoc] = await Promise.all([
    sharingOf(me.id),
    sharingOf(partner.id),
    locationOf(me.id),
    locationOf(partner.id),
  ]);

  const stale = !partnerLoc || olderThan(partnerLoc.updatedAt, 15);
  const person = (p: typeof me, loc: typeof myLoc, sharing: boolean, isMe: boolean) => ({
    id: p.id,
    name: isMe ? `${p.name} (sen)` : p.name,
    emoji: p.emoji,
    color: colorOf(p.color).bg,
    sharing,
    loc,
  });

  return (
    <>
      <Hero back="/biz#konum" title="Canlı konum" desc="Uygulama açıkken konumlarınız anlık olarak güncellenir." />

      <LiveLocation
        initial={{ me: person(me, myLoc, mySharing, true), partner: person(partner, partnerLoc, partnerSharing, false), now: new Date().toISOString() }}
      />
      {stale && (
        <div className="mt-3">
          <RequestButton partnerName={partner.name} />
        </div>
      )}

      <div className="mt-4">
        <SharingCard
          sharing={mySharing}
          partnerName={partner.name}
          updatedText={myLoc ? ago(myLoc.updatedAt) : null}
        />
      </div>

      <p className="mt-4 px-1 text-xs font-semibold text-muted">
        Canlı takip sadece uygulama açıkken çalışır: telefonlar, kapalı ya da arka plandaki uygulamaların konum göndermesine
        izin vermez. Gizlilik: Sadece en son konum saklanır, konum geçmişi tutulmaz. Paylaşımı kapatınca kayıtlı konumun hemen silinir.
        Her biriniz kendi paylaşımını kendisi açar ve kapatır.
      </p>
    </>
  );
}
