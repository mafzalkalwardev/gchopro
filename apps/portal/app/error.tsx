"use client";

import { screenCopy } from "@gchopro/core/i18n";
import { useLocale } from "@/lib/locale";

export default function PortalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useLocale();
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 text-ink">
      <div className="grid max-w-md gap-4 text-center">
        <h1 className="font-display text-4xl">{screenCopy(locale, "page_failed")}</h1>
        <button
          className="min-h-11 rounded-full bg-ink px-5 font-body text-paper"
          type="button"
          onClick={() => reset()}
        >
          {screenCopy(locale, "try_again")}
        </button>
      </div>
    </main>
  );
}
