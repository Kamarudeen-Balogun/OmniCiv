import { fetchProjects } from "@/lib/db/projects";
import { fetchMyUnitPreferences } from "@/lib/db/profile";
import { listProjectReports } from "@/lib/db/reports";
import { ChatThread, type ChatReportRef } from "@/components/orchestrator/ChatThread";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Chat with OmniCiv — OmniCiv",
  description:
    "Talk it through: describe a problem in plain words, snap a photo of one, or ask about a result — one conversation, with every number solved by the verified engine.",
};

/**
 * Chat with OmniCiv — the orchestrator front door. One conversation:
 * describe a problem, snap a photo, answer the questions, check the
 * inputs, get the engine's solved result inline, and ask about it. The
 * photo-solve and method-picker flows live inside this thread only —
 * their old standalone pages are no longer linked anywhere (kept for
 * direct links). Report narration lives here too: the thread lists the
 * user's compiled reports and explains one in plain language, in the
 * thread.
 */
export default async function ChatPage() {
  const [projects, unitPreferences] = await Promise.all([fetchProjects(), fetchMyUnitPreferences()]);
  // One round trip per project, in parallel — the old sequential loop made
  // the chat page wait for N serial DB reads (one per project) before it
  // could render. A per-project failure still resolves to no reports for
  // that project, never breaks the page.
  const perProject = await Promise.all(
    projects.map(async (p) => {
      try {
        const list = await listProjectReports(p.id);
        return list.map((r) => ({
          projectSlug: p.id,
          reportSlug: r.slug,
          title: r.title,
          projectName: p.name,
          sections: r.sections,
        }));
      } catch {
        return [];
      }
    }),
  );
  const reports: ChatReportRef[] = perProject.flat();
  return (
    <ChatThread
      projects={projects.map((p) => ({ slug: p.id, name: p.name }))}
      reports={reports}
      unitPreferences={unitPreferences}
    />
  );
}
