import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Describe a problem — OmniCiv",
  description:
    "Describe an engineering problem in plain words; OmniCiv picks the right calculation, asks for the missing inputs one at a time, and solves it with the verified engine.",
};

/**
 * Retired entry point: the chat does this now — describe the problem in plain
 * words in one conversation and the orchestrator picks the method and asks for
 * what's missing. This route redirects there so old links and bookmarks land
 * on the working flow instead of a dead end.
 */
export default function MethodPickerPage() {
  redirect("/chat");
}
