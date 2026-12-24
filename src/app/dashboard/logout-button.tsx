"use client";

import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleLogout}
      className="rounded-md border border-zinc-700 px-4 py-2 text-sm font-medium text-white transition hover:border-[#00AEEF] hover:text-[#00AEEF]"
    >
      Log out
    </button>
  );
}
