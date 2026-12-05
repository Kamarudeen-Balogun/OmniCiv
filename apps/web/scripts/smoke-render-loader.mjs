/**
 * Node module loader for the render smokes: the components under test
 * import two things plain Node cannot load — a KaTeX stylesheet
 * (Math.tsx imports katex.min.css) and next/link (which needs the Next
 * runtime). Both are stubbed here; everything else resolves normally,
 * so the smoke renders the REAL components with the REAL React.
 *
 * - Any `.css` import becomes an empty module (styles are irrelevant
 *   to a renderToString assertion on links and text).
 * - `next/link` becomes a plain anchor (same stub the coordinator's
 *   table-links harness uses under esbuild): the smoke asserts on the
 *   hrefs the components emit, and a real <a href> is what those are.
 */
export async function resolve(specifier, context, nextResolve) {
  if (specifier.endsWith(".css")) {
    return {
      url: new URL("./smoke-css-stub.mjs", import.meta.url).href,
      shortCircuit: true,
    };
  }
  if (specifier === "next/link") {
    return {
      url: new URL("./smoke-next-link-stub.mjs", import.meta.url).href,
      shortCircuit: true,
    };
  }
  return nextResolve(specifier, context);
}
