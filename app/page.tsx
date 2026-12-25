import Link from "next/link";

export default function Home() {
  return (
    <main className="shop-bg-dark flex min-h-screen flex-col items-center justify-center gap-6 px-4 text-white">
      <div className="text-center">
        <h1 className="text-3xl font-bold">Enterprise E-Commerce Platform</h1>
        <p className="mt-2 text-emerald-50">Məhsullar, sifarişlər və monitorinq bir yerdə</p>
      </div>
      <div className="flex gap-3">
        <Link
          href="/login"
          className="rounded-lg bg-white px-5 py-2.5 font-medium text-emerald-700 transition-colors hover:bg-emerald-50"
        >
          Daxil ol
        </Link>
        <Link
          href="/register"
          className="rounded-lg border border-white/60 px-5 py-2.5 font-medium text-white transition-colors hover:bg-white/10"
        >
          Qeydiyyat
        </Link>
      </div>
    </main>
  );
}