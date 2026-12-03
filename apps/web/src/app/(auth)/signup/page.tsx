import { redirect } from "next/navigation";

/**
 * /signup — there is no separate sign-up route; sign-up mode lives inside
 * the login page. Redirect instead of 404ing.
 */
export default function SignupRedirectPage() {
  redirect("/login");
}
