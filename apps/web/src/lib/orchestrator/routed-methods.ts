import "server-only";

import {
  PHOTO_FAMILIES,
  PHOTO_METHODS,
  keywordsForMethod,
  photoMethodsForPick,
  type DesignCode,
  type FamilyDescriptor,
} from "@/lib/solve-from-photo/methods";
import type { FollowUpMethod } from "@/lib/orchestrator/followup";
import type { RoutedMethod } from "@/lib/orchestrator/route-methods";

/**
 * Joining the live-catalog routes to the photo form specs.
 *
 * The join key is the engine moduleKey, never the slug: the catalog
 * slug ("beam-simply-supported") and the photo key ("beam") name the
 * same method differently, and the follow-up's "same method"
 * comparison runs on the key — a slug where the photo key belongs
 * would compare unequal and let the classifier route a new
 * calculation back to the SAME method. So:
 *
 *   - a routed method whose moduleKey has a photo spec keeps the
 *     photo key, the spec's parameters/family/code defaults, and the
 *     catalog's name/blurb/href;
 *   - a routed method with no photo spec keeps the catalog slug as
 *     its key and gets parameters: [] — it is routable but not
 *     formable (routeOnly), so the caller offers its wizard link
 *     instead of a form it cannot build.
 *
 * Known mapping exceptions fall out of the moduleKey join with no
 * special-casing: photo "beam" ↔ catalog "beam-simply-supported",
 * "manning" ↔ "manning-open-channel", "circular-curve" ↔
 * "curve-setting-out"; "hydraulic-jump" and "do-sag" match by slug.
 */

/** One routed method joined to its form spec (when one exists) — the
 *  shape /pick-method expects, plus the catalog href/moduleKey. */
export type RoutedPickMethod = {
  key: string;
  name: string;
  blurb: string;
  family?: string;
  code: string;
  parameters: {
    name: string;
    label: string;
    unit: string;
    required: boolean;
    hint?: string;
    options?: string[];
    defaultValue?: number | string;
    kind: "number" | "text";
    codeDefault?: boolean;
  }[];
  needsOneOf?: string[][];
  href: string | null;
  moduleKey: string | null;
};

/** Photo spec (if any) for a routed method, by engine moduleKey. */
function specForModuleKey(moduleKey: string | null) {
  if (!moduleKey) return null;
  return PHOTO_METHODS.find((m) => m.moduleKey === moduleKey) ?? null;
}

/**
 * Build the /pick-method vocabulary from the routed top-k: photo
 * specs supply parameters/family/code defaults; a routed method with
 * no photo spec gets parameters: [] (routeOnly). The order is the
 * routed order — best match first.
 */
export function joinRoutedMethods(
  routed: RoutedMethod[],
  code: DesignCode,
): RoutedPickMethod[] {
  const pickSpecs = photoMethodsForPick(code);
  const byKey = new Map(pickSpecs.map((s) => [s.key, s]));
  return routed.map((m) => {
    const spec = specForModuleKey(m.moduleKey);
    if (spec) {
      const pickSpec = byKey.get(spec.key);
      return {
        key: spec.key,
        name: m.name || spec.name,
        blurb: m.blurb || spec.blurb,
        ...(spec.family ? { family: spec.family } : {}),
        code: spec.code ?? code,
        parameters: pickSpec ? pickSpec.parameters : [],
        ...(pickSpec?.needsOneOf ? { needsOneOf: pickSpec.needsOneOf } : {}),
        href: m.href,
        moduleKey: m.moduleKey,
      };
    }
    return {
      key: m.key,
      name: m.name,
      blurb: m.blurb,
      code,
      parameters: [],
      href: m.href,
      moduleKey: m.moduleKey,
    };
  });
}

/**
 * Slim list for /follow-up, from the routed top-k — same key rule as
 * the pick join (photo key when a spec exists, else the catalog slug),
 * so the current-method comparison sees the same keys the picker
 * uses. Keywords are the family keywords where the method has them,
 * else the distinctive words of its name.
 */
export function slimRoutedMethods(routed: RoutedMethod[]): FollowUpMethod[] {
  return routed.map((m) => {
    const spec = specForModuleKey(m.moduleKey);
    const key = spec ? spec.key : m.key;
    return {
      key,
      name: m.name,
      blurb: m.blurb,
      ...(spec?.family ? { family: spec.family } : {}),
      keywords: keywordsForMethod(key, m.name),
    };
  });
}

/**
 * Choice families filtered to the routed keys: a family's options keep
 * only the types the router actually shortlisted, and a family with no
 * option left drops out — the classifier never asks about a type the
 * route did not consider.
 */
export function familiesForRoutedKeys(keys: readonly string[]): FamilyDescriptor[] {
  const inTopK = new Set(keys);
  const out: FamilyDescriptor[] = [];
  for (const family of PHOTO_FAMILIES) {
    const options = family.options.filter((o) => inTopK.has(o.methodKey));
    if (options.length === 0) continue;
    out.push({ ...family, options });
  }
  return out;
}
