// A thin outlined Latin cross (crossbar in the upper third, longer below),
// matching the rest of the app's stroke-style icon set — lucide's own
// "Cross" icon is a symmetric plus/medical cross, not this.
export default function LatinCross({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 3v18" />
      <path d="M6 8h12" />
    </svg>
  );
}
