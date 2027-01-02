"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import ProgramPicker from "../program-picker";

export default function SignupForm({ isCoach = false }: { isCoach?: boolean }) {
  const router = useRouter();
  const supabase = createClient();

  const [program, setProgram] = useState("");
  const [code, setCode] = useState("");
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

    if (program === "one_on_one") {
      const { data: valid, error: codeError } = await supabase.rpc(
        "check_coaching_code",
        { input_code: code }
      );
      if (codeError || !valid) {
        setLoading(false);
        setError(
          codeError
            ? "Couldn't check your referral code. Please try again."
            : "That referral code isn't valid or has already been used."
        );
        return;
      }
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          ...(!isCoach && { training_program: program }),
          ...(program === "one_on_one" && { coaching_code: code }),
        },
      },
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

    router.push("/dashboard/community");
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
          {isCoach ? "COACH SIGN UP" : "CREATE YOUR ACCOUNT"}
        </h1>
        <p className="mb-6 text-sm text-stone-400">
          Already have one?{" "}
          <Link href="/login" className="font-medium text-gold">
            Log in
          </Link>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {isCoach ? (
            <p className="text-sm text-stone-400">
              Your account starts without coach access. It&apos;s turned on by
              the site admin after you sign up.
            </p>
          ) : (
            <div className="mb-2">
              <ProgramPicker value={program} onChange={setProgram} code={code} onCodeChange={setCode} />
            </div>
          )}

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
