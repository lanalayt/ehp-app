import type { Metadata } from "next";
import SignupForm from "../signup-form";

export const metadata: Metadata = { robots: { index: false } };

// Not linked anywhere on the site. Signing up here only skips the program choice;
// coach access itself is granted by supabase/set_coaches.sql.
export default function CoachSignupPage() {
  return <SignupForm isCoach />;
}
