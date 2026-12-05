/**
 * next/link stub for the render smokes (see smoke-render-loader.mjs):
 * renders a plain anchor. React is imported by bare specifier so it is
 * the SAME instance the smoke and the components use
 * (apps/web/node_modules/react), not a second copy.
 */
import { createElement } from "react";

export default function Link({ href, children, ...props }) {
  return createElement("a", { href, ...props }, children);
}
