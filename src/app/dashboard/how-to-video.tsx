export default function HowToVideo({ videoId, liftName }: { videoId: string; liftName: string }) {
  return (
    <div className="mt-3 aspect-video w-full max-w-xl overflow-hidden rounded-xl border border-stone-800 bg-black">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&playsinline=1`}
        title={`How to do ${liftName}`}
        allow="accelerometer; encrypted-media; fullscreen; gyroscope; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className="h-full w-full"
      />
    </div>
  );
}
