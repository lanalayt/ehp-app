import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/dates";
import LatinCross from "./latin-cross";

export default async function DevotionalFeed({ today }: { today: string }) {
  const supabase = await createClient();

  const { data: devotionals } = await supabase
    .from("devotionals")
    .select("id, devotional_date, title, body")
    .lte("devotional_date", today)
    .order("devotional_date", { ascending: false })
    .limit(14);

  if (!devotionals || devotionals.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-stone-800 bg-stone-900 p-10 text-center">
        <LatinCross className="h-10 w-10 text-gold" />
        <h1 className="font-display text-3xl tracking-wide text-cream">NOTHING POSTED YET</h1>
        <p className="text-stone-400">Your coach hasn&apos;t written today&apos;s devotional yet.</p>
      </div>
    );
  }

  const [latest, ...past] = devotionals;

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-stone-900 to-black p-6">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-gold">
          <LatinCross className="h-4 w-4" />
          {formatDate(latest.devotional_date, { weekday: "long", month: "long", day: "numeric" })}
        </div>
        <h1 className="font-display mt-1 text-3xl tracking-wide text-cream">{latest.title}</h1>
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-stone-300">
          {latest.body}
        </p>
      </div>

      {past.length > 0 && (
        <div className="rounded-2xl border border-stone-800 bg-stone-900 p-5">
          <h2 className="font-display text-lg tracking-wide text-cream">PAST ENTRIES</h2>
          <ul className="mt-3 flex flex-col divide-y divide-stone-800">
            {past.map((d) => (
              <li key={d.id} className="py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-gold">
                  {formatDate(d.devotional_date, { month: "short", day: "numeric" })}
                </p>
                <p className="font-medium text-cream">{d.title}</p>
                <p className="mt-1 whitespace-pre-wrap text-sm text-stone-400">{d.body}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
