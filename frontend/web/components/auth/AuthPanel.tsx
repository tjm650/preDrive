import Image from "next/image";
import type { ReactNode } from "react";
import type { LanguageCode } from "@predrive/shared/types";
import type { AuthCopy } from "./auth-copy";

export function AuthPanel({
  children,
}: {
  children: ReactNode;
  copy: AuthCopy;
  language: LanguageCode;
  onLanguageChange: (v: LanguageCode) => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-[440px]">
        <header className="mb-8 flex justify-center">
          <a href="/" aria-label="preDrive home" className="inline-flex">
            <Image
              src="/pre-logo.png"
              alt="preDrive"
              width={164}
              height={104}
              priority
              className="h-[104px] w-[164px] object-contain"
            />
          </a>
        </header>
        <section className="rounded-xl border border-line bg-white p-6 shadow-[0_8px_30px_rgba(15,42,67,.06)] sm:p-8">
          {children}
        </section>
      </div>
    </main>
  );
}