import { PageHeader } from "@/components/layout/PageHeader";
import { JoinClassForm } from "@/components/classes/JoinClassForm";

export const dynamic = "force-dynamic";

/**
 * Join a class from a shared link: /classes/join?code=K7Q2XA. The code is
 * prefilled — one tap joins. Signed-out visitors are sent to sign in by
 * the app shell before they get here.
 */
export default async function JoinClassPage({
  searchParams,
}: {
  searchParams?: { code?: string };
}) {
  return (
    <>
      <PageHeader title="Join a class" subtitle="Your lecturer shared a code — enter it to join." />
      <div className="mx-auto max-w-xl">
        <JoinClassForm initialCode={searchParams?.code ?? ""} />
      </div>
    </>
  );
}
