import Image from "next/image";
import Link from "next/link";
import { Zap, TrendingUp, Video, ClipboardList } from "lucide-react";

const FEATURES = [
  {
    icon: ClipboardList,
    title: "Your program",
    desc: "Every day's training, built by your coach and ready when you wake up.",
  },
  {
    icon: TrendingUp,
    title: "Log every lift",
    desc: "Track sets, reps, and weight in seconds, right from your phone.",
  },
  {
    icon: Video,
    title: "Form feedback",
    desc: "Send a lift video to your coach and get notes back in the app.",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-20 text-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "repeating-linear-gradient(115deg, #00AEEF 0px, #00AEEF 2px, transparent 2px, transparent 140px)",
          }}
        />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#00AEEF] opacity-20 blur-[120px]"
        />

        <div className="relative flex flex-col items-center gap-6">
          <div className="rounded-3xl bg-white p-6 shadow-[0_0_40px_rgba(0,174,239,0.45)]">
            <Image src="/logo.png" alt="EHP Athlete" width={160} height={160} priority />
          </div>

          <h1 className="font-display max-w-lg text-5xl leading-none tracking-wide text-white sm:text-6xl">
            TRAIN WITH A PLAN,
            <br />
            NOT A GUESS
          </h1>

          <p className="max-w-sm text-balance text-lg text-zinc-400">
            Engineering High Performance — your coach&apos;s programming,
            your progress, one app.
          </p>

          <div className="mt-2 flex flex-wrap justify-center gap-4">
            <Link
              href="/signup"
              className="flex items-center gap-2 rounded-md bg-[#00AEEF] px-6 py-3 font-semibold text-black shadow-[0_0_25px_rgba(0,174,239,0.4)] transition hover:brightness-110"
            >
              <Zap className="h-4 w-4" fill="black" />
              Get started
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-zinc-700 px-6 py-3 font-semibold text-white transition hover:border-[#00AEEF] hover:text-[#00AEEF]"
            >
              Log in
            </Link>
          </div>
        </div>
      </div>

      <div className="relative border-t border-zinc-900 bg-zinc-950 px-6 py-16">
        <div className="mx-auto grid max-w-4xl gap-8 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex flex-col items-center gap-3 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#00AEEF]/10">
                <Icon className="h-6 w-6 text-[#00AEEF]" />
              </div>
              <h3 className="font-semibold text-white">{title}</h3>
              <p className="text-sm text-zinc-400">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
