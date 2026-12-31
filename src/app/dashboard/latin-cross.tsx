// Lucide's "Cross" icon is a symmetric plus/medical cross, not a Latin
// cross — this is a simple filled Latin cross (crossbar in the upper
// third, longer below) for Daily Gospel and the community like button.
export default function LatinCross({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M10 2h4v4h7v4h-7v12h-4V10H3V6h7V2z" />
    </svg>
  );
}
