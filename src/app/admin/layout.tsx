import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { AdminTopBar } from "@/components/admin/AdminTopBar";
import { SetupNotice } from "@/components/admin/SetupNotice";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Panel mamy",
  // The admin never appears in search engines.
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

/**
 * The admin is private and per-request: it is never served from a prerendered
 * shell. This marker tells Next.js so explicitly (otherwise, in demo mode where
 * only the setup screen renders, the build fails on the dynamic [id] route's
 * metadata). See node_modules/next/dist/docs/messages/blocking-prerender-metadata-runtime.md
 */
async function RequestTimeMarker() {
  await connection();
  return null;
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-paper text-[1.125rem] leading-relaxed">
      <a href="#tresc" className="skip-link">
        Przejdź do treści
      </a>
      <AdminTopBar />
      <main id="tresc" className="mx-auto max-w-[640px] px-5 pt-8 pb-28 sm:pt-12">
        {isSupabaseConfigured() ? children : <SetupNotice />}
      </main>
      <Suspense fallback={null}>
        <RequestTimeMarker />
      </Suspense>
    </div>
  );
}
