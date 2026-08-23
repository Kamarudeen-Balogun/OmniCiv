# OmniCiv — Roadmap

**Version:** 0.1 (Foundation)
**Last updated:** 2026-08-23

Phased plan from scaffold to platform. Each phase is shippable and proves a piece of the trust architecture. Dates are intentionally omitted; phases are scoped by outcome.

---

## Phase 0 — Foundation *(this scaffold)*
**Goal:** a shared, documented base everyone can build on.
- [x] Project brief, UI design, architecture, data model, API spec, guardrails, KB, compute catalog
- [x] Full monorepo folder tree with stub files
- [ ] Finalize design tokens in `globals.css` + `tailwind.config.ts`
- [ ] Compute engine I/O contract locked (incl. `steps[]` Worked Calculation)
- [ ] Supabase schema migration `0001_init.sql` runnable
- [ ] `docker-compose up` brings up web + compute + orchestrator + db + n8n

## Phase 1 — Vertical slice (Geotechnical / triaxial)
**Goal:** one method, end-to-end, proving the whole thesis.
- [ ] `geotech.triaxial` module: validation, compute, sanity checks, Mohr plot, **worked-calculation trace**
- [ ] Formula Registry entry + BS 1377-8 citation retrieval
- [ ] Ingest CSV → validate → compute → results screen with **viewable calculation** + provenance panel
- [ ] Orchestrator drafts narrative (no invented numbers) under guardrails
- [ ] Render a cited PDF with worked-calculation appendix
- **Exit criterion:** a user uploads triaxial data and gets a cited, reproducible, cross-checkable report.

## Phase 2 — Practice MVP
**Goal:** a usable professional tool for a few domains.
- [ ] Auth, workspaces, projects, RBAC (Supabase)
- [ ] Analysis wizard (domain → method → standard → inputs → run)
- [ ] 2–3 more modules (`geotech.atterberg`, `geotech.compaction`, `struct.beam`)
- [ ] Report Studio with tone linter + Draft→Review→Approved/Sealed workflow
- [ ] Provenance + Worked Calculation views polished on mobile & desktop
- [ ] Audit log

## Phase 3 — Learn MVP
**Goal:** the education flywheel on the shared engine.
- [ ] Lesson engine + first learning path (Geotechnical fundamentals)
- [ ] Interactive sandbox blocks running the real compute modules
- [ ] Checkpoints referencing real computed values; progress tracking
- [ ] Student/free tier

## Phase 4 — Scale & platform
**Goal:** breadth, collaboration, resilience, integrations.
- [ ] Module SDK documented; add materials, hydraulics, transport, surveying, QS modules
- [ ] `hydro.epanet_network` (WNTR/EPANET) + `materials.interlocking_block`
- [ ] Collaboration: comments, versioning, team roles, branding
- [ ] Offline / low-bandwidth (PWA + Pyodide core calcs + sync)
- [ ] API access + n8n instrument webhooks + enterprise/education licensing

## Cross-cutting (every phase)
- Golden-test each module against textbook/standard examples.
- Keep 100% provenance + viewable Worked Calculation on every displayed number.
- Accessibility (WCAG 2.2 AA) and mobile parity are acceptance criteria, not afterthoughts.
- Security review of the sandbox before any untrusted input path ships.

## Success gates
| Phase | Gate |
|-------|------|
| 1 | Reproducible cited report from real data, fully cross-checkable |
| 2 | A firm can standardize output with review/sign-off |
| 3 | A cohort can learn a domain on the live engine |
| 4 | New domains added via SDK without core changes; works offline |

---

*See also: [PROJECT_BRIEF.md](PROJECT_BRIEF.md) · [ARCHITECTURE.md](ARCHITECTURE.md)*
