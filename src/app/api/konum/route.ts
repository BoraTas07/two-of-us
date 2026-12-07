import { allProfiles, sessionProfileId } from "@/lib/auth";
import { locationOf, sharingOf } from "@/lib/location";
import { colorOf } from "@/lib/types";

// Canlı konum: Konum sayfası birkaç saniyede bir buradan ikinizin son konumunu alır
export const dynamic = "force-dynamic";

export async function GET() {
  const pid = await sessionProfileId();
  const profiles = await allProfiles();
  const me = profiles.find((p) => p.id === pid);
  const partner = profiles.find((p) => p.id !== pid);
  if (!me || !partner) return Response.json({ error: "Giriş yapmalısın." }, { status: 401 });
  const [myLoc, partnerLoc, mySharing, partnerSharing] = await Promise.all([
    locationOf(me.id),
    locationOf(partner.id),
    sharingOf(me.id),
    sharingOf(partner.id),
  ]);
  const person = (p: typeof me, loc: typeof myLoc, sharing: boolean, isMe: boolean) => ({
    id: p.id,
    name: isMe ? `${p.name} (sen)` : p.name,
    emoji: p.emoji,
    color: colorOf(p.color).bg,
    sharing,
    loc,
  });
  return Response.json(
    { me: person(me, myLoc, mySharing, true), partner: person(partner, partnerLoc, partnerSharing, false), now: new Date().toISOString() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
