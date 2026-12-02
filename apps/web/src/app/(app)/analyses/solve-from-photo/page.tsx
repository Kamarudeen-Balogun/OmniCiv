import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Solve from a photo — OmniCiv",
  description:
    "Snap a photo of an engineering question and get a solved answer from the verified engine, with the full worked calculation.",
};

/**
 * Retired entry point: the chat does this now — attach the photo in one
 * conversation and the orchestrator reads it, confirms the inputs with you,
 * and solves it. This route redirects there so old links and bookmarks land
 * on the working flow instead of a dead end.
 */
export default function SolveFromPhotoPage() {
  redirect("/chat");
}
