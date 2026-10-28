// Twitter's card image. Identical to the Open Graph card — re-export so there's
// one source of truth. (Twitter doesn't reliably fall back to og:image, so this
// dedicated route guarantees the large-image card renders.)
export { default, size, contentType, alt } from "./opengraph-image";
export const runtime = "edge";
