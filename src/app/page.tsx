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
    <div className="flex min-h-screen flex-col bg-black text-cream">
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 py-20 text-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "repeating-linear-gradient(115deg, var(--gold) 0px, var(--gold) 2px, transparent 2px, transparent 140px)",
          }}
        />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold opacity-20 blur-[120px]"
        />

        <div className="relative flex flex-col items-center gap-6">
          <Image src="/logo.png" alt="Engineering High Performance" width={1618} height={433} className="h-auto w-full max-w-lg" sizes="(max-width: 560px) 100vw, 512px" priority />

          <h1 className="font-display flex items-center justify-center gap-[0.25em] whitespace-nowrap text-3xl leading-none tracking-wide text-cream min-[380px]:text-4xl sm:text-6xl">
            <span>FAITH</span>{" "}
            <span aria-hidden="true" className="h-[0.16em] w-[0.16em] rounded-full bg-current" />
            <span>FITNESS</span>{" "}
            <span aria-hidden="true" className="h-[0.16em] w-[0.16em] rounded-full bg-current" />
            <span>FAMILY</span>
          </h1>

          <p className="whitespace-nowrap text-base text-stone-400 min-[380px]:text-xl sm:text-2xl">
            PERFORMANCE TRAINING FOR LIFE
          </p>

          <div className="mt-2 flex flex-col items-center gap-4">
            <Link
              href="/signup"
              className="flex items-center gap-2 rounded-md bg-gold px-6 py-3 font-semibold text-black shadow-[0_0_25px_rgba(201,159,92,0.4)] transition hover:brightness-110"
            >
              <Zap className="h-4 w-4" fill="black" />
              Get started
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-stone-700 px-6 py-3 font-semibold text-cream transition hover:border-gold hover:text-gold"
            >
              Log in
            </Link>
          </div>
        </div>
      </div>

      <div className="relative border-t border-stone-900 bg-stone-950 px-6 py-16">
        <div className="mx-auto grid max-w-4xl gap-8 sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <div key={title} className="flex flex-col items-center gap-3 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-gold/10">
                <Icon className="h-6 w-6 text-gold" />
              </div>
              <h3 className="font-semibold text-cream">{title}</h3>
              <p className="text-sm text-stone-400">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
