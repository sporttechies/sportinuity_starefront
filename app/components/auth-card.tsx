import type { ReactNode } from "react";
import SiteHeader from "./site-header";
import SiteFooter from "./site-footer";

/** Page frame for the small account pages (forgot password, reset, verify). */
export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-[#f4f7f8]">
      <SiteHeader />
      <main className="mx-auto max-w-md px-4 py-14 sm:py-20">
        <p className="text-center text-sm font-bold uppercase tracking-[.2em] text-[#17633e]">Team account</p>
        <h1 className="mt-2 text-center text-3xl font-black tracking-tight text-[#102331]">{title}</h1>
        <div className="mt-8 rounded-3xl bg-white p-6 shadow-xl sm:p-8">{children}</div>
      </main>
      <SiteFooter />
    </div>
  );
}
