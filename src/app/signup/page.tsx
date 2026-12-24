"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (!data.session) {
      setCheckEmail(true);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  if (checkEmail) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-black px-6 text-center">
        <div className="mb-6 w-fit rounded-xl bg-white p-2">
          <Image src="/logo.png" alt="EHP Athlete" width={48} height={48} />
        </div>
        <p className="max-w-sm text-white">
          Check your email ({email}) for a confirmation link, then log in.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-black px-6">
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[400px] -translate-x-1/2 rounded-full bg-[#00AEEF] opacity-20 blur-[120px]"
      />

      <div className="relative w-full max-w-sm rounded-2xl border border-zinc-800 bg-zinc-950 p-8 shadow-2xl">
        <div className="mb-6 w-fit rounded-xl bg-white p-2">
          <Image src="/logo.png" alt="EHP Athlete" width={48} height={48} />
        </div>
        <h1 className="font-display mb-1 text-3xl tracking-wide text-white">
          CREATE YOUR ACCOUNT
        </h1>
        <p className="mb-6 text-sm text-zinc-400">
          Already have one?{" "}
          <Link href="/login" className="font-medium text-[#00AEEF]">
            Log in
          </Link>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            placeholder="Full name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-md border border-zinc-700 bg-black px-4 py-2 text-white outline-none placeholder:text-zinc-500 focus:border-[#00AEEF]"
          />
          <input
            type="email"
            placeholder="Email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-md border border-zinc-700 bg-black px-4 py-2 text-white outline-none placeholder:text-zinc-500 focus:border-[#00AEEF]"
          />
          <input
            type="password"
            placeholder="Password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="rounded-md border border-zinc-700 bg-black px-4 py-2 text-white outline-none placeholder:text-zinc-500 focus:border-[#00AEEF]"
          />

          {error && <p className="text-sm text-red-400">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded-md bg-[#00AEEF] py-2 font-semibold text-black transition hover:brightness-110 disabled:opacity-50"
          >
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>
      </div>
    </div>
  );
}
