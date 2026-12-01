import { fetchProjects } from "@/lib/db/projects";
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
  const projects = await fetchProjects();
  const reports: ChatReportRef[] = [];
  for (const p of projects) {
    try {
      const list = await listProjectReports(p.id);
      for (const r of list) {
        reports.push({
          projectSlug: p.id,
          reportSlug: r.slug,
          title: r.title,
          projectName: p.name,
          sections: r.sections,
        });
      }
    } catch {
      // A reports failure must never break the chat page.
    }
  }
  return <ChatThread projects={projects.map((p) => ({ slug: p.id, name: p.name }))} reports={reports} />;
}
