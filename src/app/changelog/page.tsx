import React from 'react';
import PageShell from '@/components/layout/PageShell';
import ChangelogList from '@/components/changelog/ChangelogList';

export const metadata = {
  title: 'Catatan Pembaruan — CafePulse Solo',
  description:
    'Kabar terbaru seputar fitur, perbaikan kenyamanan, dan perkembangan direktori kafe CafePulse Solo.',
};

export default function ChangelogPage() {
  return (
    <PageShell
      activePath="/changelog"
      eyebrow="Kabar & Pembaruan"
      title="Apa yang baru di CafePulse"
      subtitle="Ringkasan pembaruan dengan bahasa santai supaya kamu tahu perubahan terbaru tanpa istilah teknis yang membingungkan."
    >
      <ChangelogList />
    </PageShell>
  );
}
