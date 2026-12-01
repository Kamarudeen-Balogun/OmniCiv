import { fetchProjects } from "@/lib/db/projects";
import { ChatThread } from "@/components/orchestrator/ChatThread";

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
 * existing /analyses/method-picker and /analyses/solve-from-photo pages
 * keep working as the same flows outside the thread.
 */
export default async function ChatPage() {
  const projects = await fetchProjects();
  return <ChatThread projects={projects.map((p) => ({ slug: p.id, name: p.name }))} />;
}
