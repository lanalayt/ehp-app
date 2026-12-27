import Image from "next/image";
import Link from "next/link";
import { Zap, TrendingUp, Video, ClipboardList, Mail } from "lucide-react";
import { TRAINING_PROGRAMS } from "@/lib/training-programs";
import PromisedLandRotator from "./promised-land-rotator";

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
        <div className="mx-auto max-w-5xl">
          <h2 className="font-display text-4xl tracking-wide text-cream sm:text-5xl">
            PROMISED LAND / 2027
          </h2>
          <p className="mt-2 max-w-xl text-stone-400">
            A full year of programming, built in named blocks. Here&apos;s the plan.
          </p>

          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <div className="overflow-hidden rounded-2xl border border-stone-800">
              <Image
                src="/promised-land/cover-v3.jpg"
                alt="Promised Land 2027 Training Program"
                width={1206}
                height={1310}
                className="h-auto w-full"
              />
            </div>
            <div className="overflow-hidden rounded-2xl border border-stone-800">
              <Image
                src="/promised-land/calendar-v2.jpg"
                alt="2027 Training Calendar"
                width={1206}
                height={1350}
                className="h-auto w-full"
              />
            </div>
            <PromisedLandRotator />
          </div>
        </div>
      </div>

      <div className="relative border-t border-stone-900 bg-black px-6 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="font-display text-4xl tracking-wide text-cream sm:text-5xl">
            CHOOSE YOUR PROGRAM
          </h2>
          <p className="mt-2 max-w-xl text-stone-400">
            TRAIN and BUILT are month-to-month group programs. Want workouts built
            just for you? Ask about 1V1 coaching.
          </p>

          <div className="mt-10 grid gap-6 sm:grid-cols-3">
            {TRAINING_PROGRAMS.map((program) => (
              <div
                key={program.id}
                className="flex flex-col items-center gap-4 rounded-2xl border border-stone-800 bg-stone-950 p-6 text-center"
              >
                {program.logo ? (
                  <Image
                    src={program.logo}
                    alt={program.name}
                    width={710}
                    height={383}
                    className="h-auto w-full max-w-48"
                  />
                ) : (
                  <span className="font-display pt-2 text-4xl leading-none tracking-wide text-cream">
                    {program.name}
                  </span>
                )}

                <p className="min-h-16 text-sm leading-relaxed text-stone-400">
                  {program.description}
                  {program.reference && (
                    <span className="mt-1 block text-gold">{program.reference}</span>
                  )}
                </p>

                {program.price ? (
                  <p className="font-display text-3xl text-cream">
                    {program.price.split("/")[0]}
                    <span className="font-sans text-sm font-normal text-stone-400">
                      /{program.price.split("/")[1]}
                    </span>
                  </p>
                ) : (
                  <p className="text-sm text-stone-400">Contact for pricing</p>
                )}

                {program.contactEmail ? (
                  <a
                    href={`mailto:${program.contactEmail}?subject=1V1 Coaching`}
                    className="flex items-center gap-2 rounded-md border border-stone-700 px-5 py-2.5 font-semibold text-cream transition hover:border-gold hover:text-gold"
                  >
                    <Mail className="h-4 w-4" />
                    Email for info
                  </a>
                ) : (
                  <Link
                    href="/signup"
                    className="rounded-md bg-gold px-5 py-2.5 font-semibold text-black transition hover:brightness-110"
                  >
                    Get started
                  </Link>
                )}
              </div>
            ))}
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
