"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    router.push("/dashboard/community");
    router.refresh();
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-black px-6">
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[400px] -translate-x-1/2 rounded-full bg-gold opacity-20 blur-[120px]"
      />

      <div className="relative w-full max-w-sm rounded-2xl border border-stone-800 bg-stone-950 p-8 shadow-2xl">
        <Image src="/logo.png" alt="Engineering High Performance" width={224} height={60} className="mb-6 h-auto w-56" />
        <h1 className="font-display mb-1 text-3xl tracking-wide text-cream">
          WELCOME BACK
        </h1>
        <p className="mb-6 text-sm text-stone-400">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-gold">
            Sign up
          </Link>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-md border border-stone-700 bg-black px-4 py-2 text-cream outline-none placeholder:text-stone-500 focus:border-gold"
          />
          <input
            type="password"
            placeholder="Password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-md border border-stone-700 bg-black px-4 py-2 text-cream outline-none placeholder:text-stone-500 focus:border-gold"
          />

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded-md bg-gold py-2 font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? "Logging in..." : "Log in"}
          </button>
        </form>
      </div>
    </div>
  );
}
