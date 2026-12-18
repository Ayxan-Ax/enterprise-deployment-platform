import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white text-black">
      <h1 className="text-2xl font-bold">Enterprise E-Commerce Platform</h1>
      <div className="flex gap-3">
        <Link href="/login" className="bg-green-500 text-white px-4 py-2 rounded-sm hover:bg-green-600">
          Daxil ol
        </Link>
        <Link href="/register" className="border border-gray-300 px-4 py-2 rounded-sm hover:bg-gray-100">
          Qeydiyyat
        </Link>
      </div>
    </main>
  );
}