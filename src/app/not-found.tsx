import Link from 'next/link';
import { Coffee, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-canvas-bg text-roast-900 flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-3xl border border-canvas-border bg-white p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-crema-500/15 text-crema-600">
          <Coffee className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-extrabold tracking-tight text-roast-900">
          Halaman tidak ditemukan
        </h1>
        <p className="text-xs leading-relaxed text-roast-600">
          Tempat atau tautan yang kamu cari mungkin sudah pindah atau belum tercatat di peta Solo.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full bg-roast-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-crema-500 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Peta Solo</span>
        </Link>
      </div>
    </main>
  );
}
