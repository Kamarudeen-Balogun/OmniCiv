/**
 * Magic-byte image verification — pure, client- and server-safe (no
 * "server-only", no Node APIs; `atob` exists in browsers and in Node).
 *
 * The browser's `file.type` is just the MIME the OS or the uploader
 * claims, so a renamed script, SVG or text file passes a
 * `file.type.startsWith("image/")` check. These checks read the first
 * bytes instead: a file is a JPEG/PNG/WebP only when its magic number
 * says so. SVG is deliberately NOT accepted — an SVG is XML, can carry
 * script/event handlers, and the logo + photo paths only ever need
 * raster photos. (An SVG inside an <img> tag is inert, but the upload
 * gate is the one place to be strict; the render path keeps its own
 * `<`/`"` guards as defence in depth.)
 *
 * Used at both ends: the picker/card sniffs the File's first bytes
 * before reading it, and the server sniffs the data URL's base64
 * payload before storing or forwarding it — the client check is a
 * courtesy, the server check is the authority.
 */

export type ImageKind = "jpeg" | "png" | "webp";

/** Kind from the first bytes, or null when the bytes match no known image. */
export function sniffImageKind(bytes: Uint8Array): ImageKind | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "jpeg"; // FF D8 FF
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "png"; // 89 50 4E 47 0D 0A 1A 0A
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 && // "RIFF"
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50 // "WEBP"
  ) {
    return "webp";
  }
  return null;
}

/**
 * Kind of a `data:image/(jpeg|png|webp);base64,...` URL, or null when the
 * shape is wrong, the declared MIME disagrees with the bytes, or the
 * payload isn't decodable. The declared kind must match the sniffed
 * kind — a `data:image/png` prefix over JPEG bytes is a renamed file.
 */
export function dataUrlImageKind(dataUrl: string): ImageKind | null {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl.trim());
  if (!m) return null;
  const declared = m[1] as ImageKind;
  const head = decodeBase64Head(m[2], 12);
  if (!head) return null;
  const sniffed = sniffImageKind(head);
  return sniffed === declared ? sniffed : null;
}

/** Decode just enough base64 for `n` bytes (4 chars → 3 bytes). */
function decodeBase64Head(b64: string, n: number): Uint8Array | null {
  const slice = b64.slice(0, Math.ceil(n / 3) * 4);
  try {
    const bin = atob(slice);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}
