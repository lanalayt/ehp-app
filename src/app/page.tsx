import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-white px-6 text-center">
      <h1 className="text-4xl font-black italic text-black">
        EHP <span className="text-[#00AEEF]">ATHLETE</span>
      </h1>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="rounded-md border border-zinc-300 px-5 py-2 font-medium text-black"
        >
          Log in
        </Link>
        <Link
          href="/signup"
          className="rounded-md bg-black px-5 py-2 font-medium text-white"
        >
          Sign up
        </Link>
      </div>
    </div>
  );
}
