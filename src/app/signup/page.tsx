"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { TRAINING_PROGRAMS } from "@/lib/training-programs";

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();

  const [program, setProgram] = useState("");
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
      options: { data: { full_name: fullName, training_program: program } },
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
        <Image src="/logo.png" alt="Engineering High Performance" width={224} height={60} className="mb-6 h-auto w-56" />
        <p className="max-w-sm text-cream">
          Check your email ({email}) for a confirmation link, then log in.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-black px-6 py-12">
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[400px] -translate-x-1/2 rounded-full bg-gold opacity-20 blur-[120px]"
      />

      <div className="relative w-full max-w-xl rounded-2xl border border-stone-800 bg-stone-950 p-6 sm:p-8 shadow-2xl">
        <Image src="/logo.png" alt="Engineering High Performance" width={224} height={60} className="mb-6 h-auto w-56" />
        <h1 className="font-display mb-1 text-3xl tracking-wide text-cream">
          CREATE YOUR ACCOUNT
        </h1>
        <p className="mb-6 text-sm text-stone-400">
          Already have one?{" "}
          <Link href="/login" className="font-medium text-gold">
            Log in
          </Link>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <fieldset className="mb-2">
            <legend className="mb-3 text-sm font-medium text-stone-300">
              Choose your program
            </legend>
            <div className="grid gap-4 sm:grid-cols-2">
              {TRAINING_PROGRAMS.map(({ id, name, logo, verse, reference }) => (
                <label
                  key={id}
                  className="relative flex cursor-pointer flex-col items-center gap-3 rounded-xl border border-stone-700 bg-black p-4 text-center transition hover:border-stone-500 has-checked:border-gold has-checked:ring-1 has-checked:ring-gold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-gold"
                >
                  <input
                    type="radio"
                    name="program"
                    value={id}
                    required
                    checked={program === id}
                    onChange={() => setProgram(id)}
                    className="absolute right-3 top-3 h-4 w-4 accent-gold"
                  />
                  <Image src={logo} alt={name} width={710} height={383} sizes="240px" className="h-auto w-full max-w-56" />
                  <span className="text-xs leading-relaxed text-stone-400">
                    {verse}
                    <span className="mt-1 block text-gold">{reference}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <input
            type="text"
            placeholder="Full name"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="rounded-md border border-stone-700 bg-black px-4 py-2 text-cream outline-none placeholder:text-stone-500 focus:border-gold"
          />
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
            minLength={6}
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
            {loading ? "Creating account..." : "Sign up"}
          </button>
        </form>
      </div>
    </div>
  );
}
