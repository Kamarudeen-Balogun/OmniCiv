"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Route } from "next";
import { Icon, type IconName } from "@/components/ui/Icon";
import { useCommandPalette } from "@/lib/stores/command";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { AUTH_DISABLED } from "@/lib/flags";

type Command = {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  icon: IconName;
  keywords?: string;
  run: () => void;
};

/** Shapes returned by /api/search — the live, workspace-scoped index the
 *  palette searches. Kept intentionally small (labels + keywords only). */
type IndexProject = { id: string; name: string; client: string; analyses: number; domain: string; standards: string[] };
type IndexMaterial = { id: string; name: string; category: string; standard: string; key: string; summary: string };
type IndexCourse = { id: string; title: string; domain: string; level: string; summary: string };
type IndexMethod = {
  id: string;
  name: string;
  domain: string;
  category: string;
  standards: string[];
  outputs: string[];
  summary: string;
  status: string;
  href: string | null;
  abbrev: string | null;
};
type IndexDomain = { key: string; name: string; icon: IconName };
type IndexAnalysis = { id: string; projectId: string; projectName: string; name: string; module: string; status: string; summary: string };
type IndexReport = { id: string; projectId: string; projectName: string; title: string; status: string; sections: number };
type IndexDataset = { id: string; projectId: string; projectName: string; name: string; kind: string; rows: number; status: string; standard: string };
type IndexStandard = { code: string; slug: string; title: string; family: string; domain: string; domainName: string; kind: string; kindLabel: string };
type SearchIndex = {
  projects: IndexProject[];
  materials: IndexMaterial[];
  courses: IndexCourse[];
  methods: IndexMethod[];
  analyses: IndexAnalysis[];
  reports: IndexReport[];
  datasets: IndexDataset[];
  standards: IndexStandard[];
  domains: IndexDomain[];
};

function flipTheme() {
  const root = document.documentElement;
  const isDark =
    root.getAttribute("data-theme") === "dark" ||
    (!root.getAttribute("data-theme") &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  const next = isDark ? "light" : "dark";
  root.setAttribute("data-theme", next);
  try {
    localStorage.setItem("omniciv-theme", next);
  } catch {
    /* ignore */
  }
}

// Set once the sign-out POST is sent — the palette closes on run, so the
// only real risk is a double-submit (two rapid Enter/clicks queuing two
// POSTs). Navigation follows immediately; nothing needs resetting.
let signOutSent = false;

function signOut() {
  // Real POST navigation so the 303 → /login redirect is followed.
  if (signOutSent) return;
  signOutSent = true;
  const form = document.createElement("form");
  form.method = "POST";
  form.action = "/auth/signout";
  document.body.appendChild(form);
  form.submit();
}

/** Substring match per query word — a command only shows when every word of
 * the query appears in its label, sublabel or keywords, so typing narrows
 * the list instead of merely re-sorting it. Earlier matches score higher,
 * so the best matches come first. */
function score(haystack: string, q: string): number | null {
  const needle = q.trim().toLowerCase();
  if (!needle) return 0;
  const h = haystack.toLowerCase();
  let total = 0;
  for (const word of needle.split(/\s+/)) {
    const at = h.indexOf(word);
    if (at === -1) return null;
    total += 1000 - at;
  }
  return total;
}

export function CommandPalette() {
  const router = useRouter();
  const { open, setOpen } = useCommandPalette();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  // Type filter: null = All types. One tap narrows the shown results to a
  // single result group (Methods / Analyses / Reports / …); All clears it.
  const [typeFilter, setTypeFilter] = useState<string | null>(null);
  const [index, setIndex] = useState<SearchIndex | null>(null);
  const [indexLoaded, setIndexLoaded] = useState(false);
  // Whether the visitor is signed in. The palette mounts on public pages too
  // (SiteHeader), so it cannot assume an authed user: signed-out visitors get
  // only public pages — nothing else — and never the workspace nav, actions
  // or index. Resolved from the browser session on mount (local, no network)
  // and kept fresh while the page lives; defaults to signed-out until proven
  // otherwise, so the safe set is what a signed-out visitor sees even before
  // the check resolves. Demo mode (auth off) opens the whole app, so it
  // counts as signed in here.
  const [signedIn, setSignedIn] = useState(false);
  useEffect(() => {
    if (AUTH_DISABLED) {
      setSignedIn(true);
      return;
    }
    const client = getSupabaseBrowserClient();
    if (!client) return;
    let cancelled = false;
    client.auth.getSession().then(({ data }) => {
      if (!cancelled) setSignedIn(!!data.session);
    });
    const { data: sub } = client.auth.onAuthStateChange((_event, session) => {
      if (!cancelled) setSignedIn(!!session);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Load the live search index once, the first time the palette opens. Until it
  // arrives (or if it fails) the palette still works for navigation + actions.
  useEffect(() => {
    if (!open || indexLoaded) return;
    let cancelled = false;
    fetch("/api/search")
      .then((r) => (r.ok ? r.json() : null))
      .then((data: SearchIndex | null) => {
        if (!cancelled && data && !("error" in data)) setIndex(data);
      })
      .catch(() => {
        /* leave index null — nav/actions still work */
      })
      .finally(() => {
        if (!cancelled) setIndexLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [open, indexLoaded]);

  const go = (href: Route) => () => {
    setOpen(false);
    router.push(href);
  };

  const commands = useMemo<Command[]>(() => {
    // The palette is auth-aware in both directions. Signed-out visitors get
    // only pages they can actually open without an account — every authed
    // destination (/dashboard, /projects, /methods, /knowledge, /learn,
    // /reports, /settings, /materials) redirects a signed-out visitor to
    // /login, and methods are login-gated too, so there is no method search
    // for visitors either. Signed-in members get their own destinations and
    // actions instead — the public pages do not belong in their palette.
    // (The two nav lists are separate typed consts so the icon literals keep
    // their IconName type through the ternary.)
    const authedNav: Command[] = [
      { id: "nav-home", group: "Go to", label: "Dashboard", icon: "home", keywords: "home", run: go("/dashboard") },
      { id: "nav-methods", group: "Go to", label: "Methods & tests", icon: "beaker", run: go("/methods") },
      { id: "nav-projects", group: "Go to", label: "Projects", icon: "projects", run: go("/projects") },
      { id: "nav-materials", group: "Go to", label: "Materials", icon: "layers", run: go("/materials") },
      { id: "nav-knowledge", group: "Go to", label: "Knowledge base", icon: "knowledge", run: go("/knowledge") },
      { id: "nav-learn", group: "Go to", label: "Learn", icon: "learn", run: go("/learn") },
      { id: "nav-reports", group: "Go to", label: "Reports", icon: "reports", run: go("/reports") },
      { id: "nav-settings", group: "Go to", label: "Settings", icon: "settings", run: go("/settings") },
    ];
    const publicNav: Command[] = [
      { id: "nav-home", group: "Go to", label: "Home", icon: "home", keywords: "home landing", run: go("/") },
      { id: "nav-try", group: "Go to", label: "Try it", icon: "beaker", keywords: "try demo example", run: go("/try") },
      { id: "nav-docs", group: "Go to", label: "Docs", icon: "book", keywords: "documentation help guide", run: go("/docs") },
      { id: "nav-verify", group: "Go to", label: "Verify a calculation", icon: "check", keywords: "verify check", run: go("/verify") },
      { id: "nav-donate", group: "Go to", label: "Donate", icon: "star", keywords: "donate support", run: go("/donate") },
      { id: "nav-signin", group: "Go to", label: "Sign in", icon: "user", keywords: "login sign in account", run: go("/login") },
    ];
    const nav = signedIn ? authedNav : publicNav;
    const actions: Command[] = signedIn
      ? [
          { id: "act-new-analysis", group: "Actions", label: "New analysis", sublabel: "Run a verified computation", icon: "plus", keywords: "compute run triaxial", run: go("/analyses/new") },
          { id: "act-new-project", group: "Actions", label: "New project", icon: "folder", keywords: "create", run: go("/projects/new") },
          { id: "act-theme", group: "Actions", label: "Toggle theme", sublabel: "Light / dark", icon: "moon", keywords: "dark light mode", run: () => { flipTheme(); setOpen(false); } },
          ...(AUTH_DISABLED
            ? []
            : [{ id: "act-signout", group: "Actions", label: "Sign out", icon: "logout" as IconName, keywords: "logout leave", run: () => { setOpen(false); signOut(); } }]),
        ]
      : [];
    // Everything below is live, workspace-scoped data pulled from /api/search.
    // Until the index loads (or if it failed) these are simply empty — the
    // palette still navigates and runs actions.
    const domainByKey = new Map((index?.domains ?? []).map((d) => [d.key, d]));

    const projects: Command[] = (index?.projects ?? []).map((p) => ({
      id: `proj-${p.id}`,
      group: "Projects",
      label: p.name,
      sublabel: `${p.client} · ${p.analyses} ${p.analyses === 1 ? "analysis" : "analyses"}`,
      icon: "projects",
      keywords: `${p.client} ${p.domain} ${p.standards.join(" ")}`,
      run: go(`/projects/${p.id}` as Route),
    }));
    const materials: Command[] = (index?.materials ?? []).map((m) => ({
      id: `mat-${m.id}`,
      group: "Materials",
      label: m.name,
      sublabel: `${m.category} · ${m.standard}`,
      icon: "layers",
      keywords: `${m.key} ${m.category} ${m.summary}`,
      run: go(`/materials/${m.id}` as Route),
    }));
    const courses: Command[] = (index?.courses ?? []).map((c) => ({
      id: `course-${c.id}`,
      group: "Learn",
      label: c.title,
      sublabel: `${c.domain} · ${c.level} · course`,
      icon: "learn",
      keywords: `learn course lesson test ${c.domain} ${c.summary}`,
      run: go(`/learn/${c.id}` as Route),
    }));
    // The full methods catalog is searchable here so any test is one keystroke
    // away. Live methods jump straight into their run; planned ones open the
    // catalog (honestly labelled) rather than pretending to compute.
    const methods: Command[] = (index?.methods ?? []).map((m) => {
      const live = m.status === "live";
      const domain = domainByKey.get(m.domain);
      return {
        id: `method-${m.id}`,
        group: "Methods",
        label: m.name,
        sublabel: `${domain?.name ?? m.domain} · ${live ? "Live — run now" : "Planned"}`,
        icon: domain?.icon ?? "beaker",
        keywords: `${m.abbrev ?? ""} ${m.category} ${m.standards.join(" ")} ${m.outputs.join(" ")} ${m.summary} test method`,
        run: live && m.href ? go(m.href as Route) : go("/methods"),
      };
    });
    // Saved work, straight to its page: an analysis by the module that produced
    // it (a saved analysis has no free-text title), a report by its title, a
    // dataset by its name (to the project's data page — datasets have no detail
    // page of their own), and a standard by its code (to its Knowledge page).
    const analyses: Command[] = (index?.analyses ?? []).map((a) => ({
      id: `analysis-${a.projectId}-${a.id}`,
      group: "Analyses",
      label: a.name,
      sublabel: `${a.projectName} · ${a.status}${a.summary ? ` · ${a.summary}` : ""}`,
      icon: "activity",
      keywords: `${a.module} ${a.summary} ${a.projectName} analysis result`,
      run: go(`/projects/${a.projectId}/analyses/${a.id}` as Route),
    }));
    const reports: Command[] = (index?.reports ?? []).map((r) => ({
      id: `report-${r.projectId}-${r.id}`,
      group: "Reports",
      label: r.title,
      sublabel: `${r.projectName} · ${r.status} · ${r.sections} ${r.sections === 1 ? "section" : "sections"}`,
      icon: "reports",
      keywords: `${r.title} ${r.projectName} report`,
      run: go(`/projects/${r.projectId}/reports/${r.id}` as Route),
    }));
    const datasets: Command[] = (index?.datasets ?? []).map((d) => ({
      id: `dataset-${d.projectId}-${d.id}`,
      group: "Datasets",
      label: d.name,
      sublabel: `${d.projectName} · ${d.kind} · ${d.rows} ${d.rows === 1 ? "row" : "rows"} · ${d.status}`,
      icon: "table",
      keywords: `${d.name} ${d.kind} ${d.standard} ${d.projectName} data`,
      run: go(`/projects/${d.projectId}/data` as Route),
    }));
    const standards: Command[] = (index?.standards ?? []).map((s) => ({
      id: `standard-${s.slug}`,
      group: "Standards",
      label: s.code,
      sublabel: s.title,
      icon: "book",
      keywords: `${s.code} ${s.title} ${s.family} ${s.domainName} ${s.kindLabel} standard code reference`,
      run: go(`/knowledge/${s.slug}` as Route),
    }));
    return [...nav, ...actions, ...projects, ...materials, ...courses, ...methods, ...analyses, ...reports, ...datasets, ...standards];
  }, [router, index, signedIn]); // eslint-disable-line react-hooks/exhaustive-deps

  // All query matches, before the type filter is applied.
  const scored = useMemo(() => {
    const q = query.trim();
    const matched = commands
      .map((c) => ({ c, s: score(`${c.label} ${c.sublabel ?? ""} ${c.keywords ?? ""}`, q) }))
      .filter((x) => x.s !== null) as { c: Command; s: number }[];
    if (q) matched.sort((a, b) => b.s - a.s);
    return matched.map((x) => x.c);
  }, [commands, query]);

  // The type filter narrows the shown results to one group; All clears it.
  // Nav ("Go to") and "Actions" are not result types, so they are hidden
  // while a filter is active.
  const results = useMemo(
    () => (typeFilter ? scored.filter((c) => c.group === typeFilter) : scored),
    [scored, typeFilter],
  );

  // Match counts per result type, for the chips. Only types with at least
  // one match for the current query get a chip.
  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of scored) counts.set(c.group, (counts.get(c.group) ?? 0) + 1);
    return counts;
  }, [scored]);

  // Chip order: the three types a lecturer filters by most, then the rest
  // in the palette's display order.
  const typeFilterOptions = useMemo(
    () =>
      ["Methods", "Analyses", "Reports", "Projects", "Datasets", "Materials", "Standards", "Learn"].filter(
        (g) => (typeCounts.get(g) ?? 0) > 0,
      ),
    [typeCounts],
  );

  // Group in display order while preserving relevance sort within.
  const grouped = useMemo(() => {
    const order = ["Methods", "Analyses", "Reports", "Projects", "Datasets", "Materials", "Standards", "Learn", "Go to", "Actions"];
    const byGroup = new Map<string, Command[]>();
    for (const c of results) {
      if (!byGroup.has(c.group)) byGroup.set(c.group, []);
      byGroup.get(c.group)!.push(c);
    }
    const keys = query.trim()
      ? Array.from(byGroup.keys())
      : order.filter((k) => byGroup.has(k));
    return keys.map((k) => ({ group: k, items: byGroup.get(k)! }));
  }, [results, query]);

  const flat = useMemo(() => grouped.flatMap((g) => g.items), [grouped]);

  // Global ⌘K / Ctrl+K toggle.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        useCommandPalette.getState().toggle();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Reset + focus + scroll lock on open.
  //
  // Focus waits out the card's pop-in entrance (250ms, `--dur-med` in
  // globals.css) before landing on the input: focusing at 20ms painted the
  // :focus-visible ring while the card was still mid-animation, and on the
  // first open the ring was seen shifted right of the field with the search
  // icon outside it. Focusing on the settled box paints the ring once,
  // in the right place. 260ms is still inside a normal open-then-type beat.
  useEffect(() => {
    if (open) {
      setQuery("");
      setTypeFilter(null);
      setActive(0);
      const t = setTimeout(() => inputRef.current?.focus(), 260);
      document.body.style.overflow = "hidden";
      return () => {
        clearTimeout(t);
        document.body.style.overflow = "";
      };
    }
  }, [open]);

  useEffect(() => {
    setActive(0);
  }, [query, typeFilter]);

  // Picking a type re-focuses the search input, so arrow-key navigation
  // keeps working on the filtered list without an extra tap.
  function chooseTypeFilter(group: string | null) {
    setTypeFilter(group);
    setActive(0);
    inputRef.current?.focus();
  }

  // Keep the selection on a visible row when the filtered list shrinks
  // (e.g. the index loads while a query is typed).
  useEffect(() => {
    setActive((a) => Math.min(a, Math.max(0, flat.length - 1)));
  }, [flat.length]);

  // Keep active row in view.
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((a) => Math.min(flat.length - 1, a + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      flat[active]?.run();
    }
  }

  let runningIndex = -1;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh] sm:pt-[16vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="overlay-in absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />
      <div
        className="pop-in card relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden p-0 shadow-lg"
        onKeyDown={onKeyDown}
      >
        {/* Search input — the shared field treatment (see globals `.input`):
            a real field box with a leading icon and the Esc hint inside it,
            the same treatment as the project invite email box. The input
            itself is unchanged (value, filter, keyboard nav, Escape). */}
        <div className="border-b border-border p-3">
          <div className="relative flex items-center">
            <Icon
              name="search"
              size={18}
              className="pointer-events-none absolute left-3.5 shrink-0 text-faint"
            />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              // Short placeholder on purpose: the old 71-character one
              // ("Search methods, projects, analyses, reports, datasets,
              // standards…") clipped at phone width ("…ana…"). This fits
              // even at 360px with the icon + padding in place.
              // Signed-out visitors can only go to public pages — the
              // placeholder says so instead of promising methods.
              placeholder={signedIn ? "Search methods, projects…" : "Search pages…"}
              // pr-3 at base, pr-14 from sm: the Esc pill is hidden below
              // sm, so the old unconditional pr-14 was dead padding that
              // stole the room the placeholder needed.
              className="input h-12 min-w-0 flex-1 pl-11 pr-3 text-[0.95rem] sm:h-14 sm:pr-14"
              aria-label="Command palette search"
            />
            <span className="kbd pointer-events-none absolute right-3 hidden sm:inline-flex">Esc</span>
          </div>
        </div>

        {/* Type filter — one tap narrows the results to a single type.
            Only types with a match for the current query get a chip. */}
        {typeFilterOptions.length > 0 ? (
          <div
            className="flex gap-2 overflow-x-auto border-b border-border px-3 py-2"
            role="group"
            aria-label="Filter results by type"
          >
            <button
              type="button"
              onClick={() => chooseTypeFilter(null)}
              aria-pressed={typeFilter === null}
              className={[
                "min-h-11 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors",
                typeFilter === null ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted hover:bg-primary-soft",
              ].join(" ")}
            >
              All
            </button>
            {typeFilterOptions.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => chooseTypeFilter(g)}
                aria-pressed={typeFilter === g}
                className={[
                  "min-h-11 shrink-0 whitespace-nowrap rounded-full px-3 text-xs font-medium transition-colors",
                  typeFilter === g ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted hover:bg-primary-soft",
                ].join(" ")}
              >
                {g} <span className="opacity-75">{typeCounts.get(g)}</span>
              </button>
            ))}
          </div>
        ) : null}

        {/* Results */}
        <div ref={listRef} className="flex-1 overflow-y-auto p-2">
          {flat.length === 0 ? (
            <div className="px-3 py-10 text-center text-sm text-muted">
              {typeFilter ? (
                <>
                  <p>
                    No {typeFilter.toLowerCase()} match{query.trim() ? ` for “${query}”` : ""}.
                  </p>
                  <button
                    type="button"
                    onClick={() => chooseTypeFilter(null)}
                    className="mt-3 min-h-11 rounded-full bg-surface-2 px-4 text-xs font-medium text-muted transition-colors hover:bg-primary-soft"
                  >
                    Show all types
                  </button>
                </>
              ) : (
                <p>No matches for “{query}”.</p>
              )}
            </div>
          ) : (
            grouped.map((g, gi) => (
              // A little air between groups after the first — the next
              // section header was sitting almost on the previous group's
              // last row.
              <div key={g.group} className={gi === 0 ? "mb-1" : "mb-1 mt-2"}>
                <p className="px-3 py-1.5 text-[0.66rem] font-semibold uppercase tracking-wider text-faint">
                  {g.group}
                </p>
                {g.items.map((c) => {
                  runningIndex++;
                  const idx = runningIndex;
                  const isActive = idx === active;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      data-index={idx}
                      onMouseMove={() => setActive(idx)}
                      onClick={() => c.run()}
                      className={[
                        "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors",
                        isActive ? "bg-primary-soft" : "hover:bg-surface-2",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "grid h-8 w-8 shrink-0 place-items-center rounded-md",
                          isActive ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted",
                        ].join(" ")}
                      >
                        <Icon name={c.icon} size={16} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate text-sm ${isActive ? "font-semibold text-primary" : "font-medium"}`}>
                          {c.label}
                        </span>
                        {c.sublabel ? (
                          <span className="block truncate text-xs text-muted">{c.sublabel}</span>
                        ) : null}
                      </span>
                      {isActive ? <Icon name="enter" size={15} className="shrink-0 text-primary" /> : null}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer hint — wraps on small phones now that it carries the Esc
            hint too. The Esc pill in the field is hidden below sm, so the
            footer is where the hint lives at phone width (it was absent
            entirely at 546px: the footer only said navigate / open). */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-4 py-2 text-xs text-faint">
          <span className="inline-flex items-center gap-1.5">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> navigate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="kbd">↵</span> open
          </span>
          <span className="inline-flex items-center gap-1.5 sm:hidden">
            <span className="kbd">Esc</span> close
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5">
            <Icon name="command" size={13} /> OmniCiv
          </span>
        </div>
      </div>
    </div>
  );
}
