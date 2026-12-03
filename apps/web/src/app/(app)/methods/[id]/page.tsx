import { redirect } from "next/navigation";

/**
 * /methods/<id> — there is no method detail page; every catalog link goes
 * straight to the wizard. Redirect to the wizard with the method
 * pre-selected (the wizard only pre-selects values that resolve to a real
 * method config, so an unknown id lands on the picker instead of breaking).
 */
export default function MethodRedirectPage({ params }: { params: { id: string } }) {
  redirect(`/analyses/new?method=${encodeURIComponent(params.id)}`);
}
