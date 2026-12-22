import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import DeveloperApiSection from '@/components/developer/DeveloperApiSection';

export const metadata = {
  title: 'API Publik — CafePulse Solo',
  description: 'Akses data terbuka CafePulse Solo untuk riset, tugas akhir, atau aplikasi.',
};

export default function DevelopersPage() {
  return (
    <main className="min-h-screen bg-roast-950 text-white">
      <div className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs font-semibold text-roast-100 hover:bg-white/10 transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali ke Peta Solo</span>
        </Link>
      </div>
      <DeveloperApiSection />
    </main>
  );
}
