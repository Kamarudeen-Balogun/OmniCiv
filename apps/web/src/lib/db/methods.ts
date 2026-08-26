import "server-only";
import { getDbContext } from "@/lib/db/context";
import type { Tables } from "@/lib/db/database.types";
import type { Domain, Method, MethodStatus } from "@/lib/data/methods";
import type { IconName } from "@/components/ui/Icon";

/**
 * Live reads for the Methods & Tests catalog (and the ⌘K command palette).
 * Mirrors the selectors in `lib/data/methods` but sourced from the DB, so the
 * catalog is a real table the roadmap grows by INSERT — not a code edit.
 */

function toDomain(r: Tables<"method_domains">): Domain {
  return { key: r.key, name: r.name, icon: (r.icon ?? "grid") as IconName, blurb: r.blurb ?? "" };
}

function toMethod(r: Tables<"method_catalog">): Method {
  return {
    id: r.id,
    domain: r.domain,
    category: r.category ?? "",
    name: r.name,
    abbrev: r.abbrev ?? undefined,
    standards: r.standards ?? [],
    summary: r.summary ?? "",
    outputs: r.outputs ?? [],
    status: r.status as MethodStatus,
    moduleKey: r.module_key ?? undefined,
    href: r.href ?? undefined,
  };
}

export async function fetchDomains(): Promise<Domain[]> {
  const { db } = await getDbContext();
  const { data, error } = await db.from("method_domains").select("*").order("sort_order");
  if (error) throw new Error(`fetchDomains: ${error.message}`);
  return (data ?? []).map(toDomain);
}

export async function fetchMethods(): Promise<Method[]> {
  const { db } = await getDbContext();
  const { data, error } = await db.from("method_catalog").select("*").order("sort_order");
  if (error) throw new Error(`fetchMethods: ${error.message}`);
  return (data ?? []).map(toMethod);
}

/** Domains + catalog + honest totals in one grouped fetch, for the Methods hub
 *  and the command palette. */
export async function fetchCatalog(): Promise<{
  domains: Domain[];
  methods: Method[];
  stats: { total: number; live: number; domains: number };
}> {
  const [domains, methods] = await Promise.all([fetchDomains(), fetchMethods()]);
  return {
    domains,
    methods,
    stats: {
      total: methods.length,
      live: methods.filter((m) => m.status === "live").length,
      domains: domains.length,
    },
  };
}

export async function fetchMethod(id: string): Promise<Method | null> {
  const { db } = await getDbContext();
  const { data, error } = await db.from("method_catalog").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(`fetchMethod(${id}): ${error.message}`);
  return data ? toMethod(data) : null;
}

/** Live-method lookup by engine module key (used by the analysis wizard). */
export async function fetchMethodByModuleKey(moduleKey: string): Promise<Method | null> {
  const { db } = await getDbContext();
  const { data, error } = await db
    .from("method_catalog")
    .select("*")
    .eq("module_key", moduleKey)
    .maybeSingle();
  if (error) throw new Error(`fetchMethodByModuleKey(${moduleKey}): ${error.message}`);
  return data ? toMethod(data) : null;
}
