import Link from "next/link";
import { YarnBallArt } from "@/components/art/YarnBallArt";
import { AdminHeading, KraftCard } from "./ui";

/**
 * Shown on every /admin page while Supabase keys are missing (demo mode).
 * Honest: no fake login form that pretends to work.
 */
export function SetupNotice() {
  return (
    <section aria-labelledby="setup-title" className="space-y-6">
      <AdminHeading id="setup-title" kicker="panel mamy">
        Panel jeszcze nie jest podłączony
      </AdminHeading>
      <KraftCard className="space-y-4 text-[1.125rem] leading-relaxed">
        <div className="flex items-center gap-4">
          <YarnBallArt size={56} className="shrink-0" />
          <p>
            Tutaj mama będzie dodawać swoje czapki i szaliki. Zanim to zadziała, Antoni musi raz połączyć stronę z bazą
            danych.
          </p>
        </div>
        <p>
          <strong className="font-semibold">Dla Antoniego:</strong> dodaj klucze Supabase (
          <code className="tabular rounded-[2px] bg-paper px-1.5 py-0.5 text-[1.125rem]">NEXT_PUBLIC_SUPABASE_URL</code> i{" "}
          <code className="tabular rounded-[2px] bg-paper px-1.5 py-0.5 text-[1.125rem]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>)
          i uruchom stronę ponownie. Wszystkie kroki są w pliku <span className="font-semibold">README.md</span> oraz{" "}
          <span className="font-semibold">docs/supabase-setup.md</span>.
        </p>
        <p className="text-ink-soft">Do tego czasu strona pokazuje przykładowe produkty, oznaczone jako „przykład”.</p>
      </KraftCard>
      <Link href="/" className="btn btn-secondary min-h-[56px]! px-6! text-[1.125rem]!">
        Wróć na stronę
      </Link>
    </section>
  );
}
