import type { Metadata } from "next";
import { Suspense } from "react";
import { Header } from "@/components/site/Header";
import { Hero } from "@/components/site/Hero";
import { ThreadLine } from "@/components/site/ThreadLine";
import { TrustStrip } from "@/components/site/TrustStrip";
import { ProductSection } from "@/components/site/ProductSection";
import { ProductGridSkeleton } from "@/components/site/ProductGridSkeleton";
import { HowBuyingWorks } from "@/components/site/HowBuyingWorks";
import { CustomOrder } from "@/components/site/CustomOrder";
import { MeetMum } from "@/components/site/MeetMum";
import { YarnCare } from "@/components/site/YarnCare";
import { Reviews } from "@/components/site/Reviews";
import { FAQ } from "@/components/site/FAQ";
import { Footer } from "@/components/site/Footer";
import { StickyMobileCta } from "@/components/site/StickyMobileCta";
import { StructuredData } from "@/components/seo/StructuredData";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/*
 * HOMEPAGE. Section order follows the blueprint:
 * Header · Hero · Trust strip · Dostępne od ręki · Jak kupić · Na zamówienie ·
 * Poznaj mamę · Włóczka i pielęgnacja · Opinie (hidden until 3 real) · Pytania · Kontakt/stopka
 *
 * Anchor ids (used by nav + buttons):
 *   #dostepne  #jak-kupic  #na-zamowienie  #o-mamie  #pielegnacja  #opinie  #pytania  #kontakt
 *
 * Cross-component DOM contracts (no shared state library needed):
 *   [data-thread-start]  hero hat's loose end, where the page thread begins
 *   [data-thread-loop]   section headings, the thread ties a small loop at their height
 *   [data-thread-end]    footer yarn ball centre, where the thread ends
 *   window event "hat:drawn"      HatLine finished drawing (thread may start unrolling)
 *   window event "order:similar"  detail {name: string, colour: string | null}, from a sold tag's "Zamów podobną"
 */
export function generateMetadata(): Metadata {
  const demo = !isSupabaseConfigured();
  return {
    alternates: { canonical: "/" },
    // Demo mode shows example products: never index them as real offers.
    robots: demo ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export default function HomePage() {
  return (
    <div className="relative">
      <a href="#tresc" className="skip-link">
        Przejdź do treści
      </a>
      <ThreadLine />
      <Header />
      <main id="tresc" tabIndex={-1} className="relative outline-none">
        <StructuredData />
        <Hero />
        <TrustStrip />
        <Suspense fallback={<ProductGridSkeleton />}>
          <ProductSection />
        </Suspense>
        <HowBuyingWorks />
        <CustomOrder />
        <MeetMum />
        <YarnCare />
        <Reviews />
        <FAQ />
      </main>
      <Footer />
      <StickyMobileCta />
    </div>
  );
}
