import { ResetPasswordForm } from "./ResetPasswordForm";

/**
 * Set a new password, reached from a reset link.
 *
 * The link goes through /auth/callback first, which exchanges its `code`
 * for a recovery session — so by the time this page renders, the browser
 * already holds the session updateUser() needs. A direct visit with no
 * session gets the expired-link state from the form, not a password box.
 */
export default function ResetPasswordPage() {
  return <ResetPasswordForm />;
}
