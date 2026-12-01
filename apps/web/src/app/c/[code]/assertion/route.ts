import { NextResponse } from "next/server";
import { fetchCertificateByCode } from "@/lib/db/certificates";
import { fetchTrackCertificateByCode } from "@/lib/db/track-certificates";
import { buildAssertion, buildTrackAssertion } from "@/lib/learn/assertion";

/**
 * Machine-readable Open Badges 3.0 assertion for a certificate, at
 * /c/<code>/assertion. Rebuilt from the hosted record on every request —
 * the served JSON is always the authority, never a stored copy. Unknown
 * codes 404, like the verification page. Course certificates resolve
 * first; track certificates resolve from their own table.
 */
export const dynamic = "force-dynamic";

export async function GET(_req: Request, { params }: { params: { code: string } }) {
  const cert = await fetchCertificateByCode(params.code);
  if (cert) {
    return new NextResponse(JSON.stringify(buildAssertion(cert), null, 2), {
      headers: { "content-type": "application/ld+json; charset=utf-8" },
    });
  }
  const trackCert = await fetchTrackCertificateByCode(params.code);
  if (!trackCert) return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  return new NextResponse(JSON.stringify(buildTrackAssertion(trackCert), null, 2), {
    headers: { "content-type": "application/ld+json; charset=utf-8" },
  });
}
