"use client";

export default function Error({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white text-black p-6">
      <h1 className="text-2xl font-bold">Xəta baş verdi</h1>
      <p className="text-gray-600">Gözlənilməz problem yarandı. Yenidən cəhd edin.</p>
      <button
        onClick={() => reset()}
        className="bg-green-500 text-white px-4 py-2 rounded-sm hover:bg-green-600"
      >
        Yenidən yoxla
      </button>
    </main>
  );
}