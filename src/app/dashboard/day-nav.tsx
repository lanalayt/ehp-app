import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, formatDate } from "@/lib/dates";

const dayLink =
  "flex items-center gap-1 rounded-md border border-stone-700 px-3 py-1.5 text-sm font-medium text-cream transition hover:border-gold hover:text-gold";

export default function DayNav({
  date,
  today,
  view,
}: {
  date: string;
  today: string;
  view: string;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <Link href={`/dashboard?view=${view}&date=${addDays(date, -1)}`} className={dayLink}>
        <ChevronLeft className="h-4 w-4" />
        {formatDate(addDays(date, -1), { weekday: "short" })}
      </Link>
      <div className="flex flex-col items-center gap-0.5 text-center">
        <span className="text-sm font-semibold text-cream">
          {formatDate(date, { weekday: "long", month: "long", day: "numeric" })}
        </span>
        {date !== today && (
          <Link href={`/dashboard?view=${view}`} className="text-xs font-medium text-gold">
            Back to today
          </Link>
        )}
      </div>
      <Link href={`/dashboard?view=${view}&date=${addDays(date, 1)}`} className={dayLink}>
        {formatDate(addDays(date, 1), { weekday: "short" })}
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}
