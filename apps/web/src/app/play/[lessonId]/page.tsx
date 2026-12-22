import Link from 'next/link';
import { getLessonById } from '@/lib/curriculum';
import { LessonPlayer } from '@/components/games/LessonPlayer';
import { TutuMascot } from '@/components/mascot/TutuMascot';
import { ProfileGuard } from '@/components/onboarding/ProfileGuard';

export default async function PlayLessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const lesson = getLessonById(lessonId);

  if (!lesson) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <div className="rounded-[32px] border-4 border-white bg-white/95 p-8 shadow-2xl">
          <div className="flex justify-center">
            <TutuMascot size={110} expression="curious" />
          </div>
          <h1 className="font-display mt-3 text-2xl font-bold text-slate-800">
            Bab &ldquo;{lessonId}&rdquo; Belum Tersedia
          </h1>
          <p className="mt-2 text-sm font-semibold text-slate-500">
            Yuk kembali ke Peta Pulau dan pilih Bab 1.1 – 4.4 bersama Tutu!
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 text-base font-extrabold text-white shadow-[0_5px_0_#c2410c]"
          >
            🏠 Kembali ke Home
          </Link>
        </div>
      </main>
    );
  }

  return (
    <ProfileGuard>
      <LessonPlayer lesson={lesson} />
    </ProfileGuard>
  );
}
