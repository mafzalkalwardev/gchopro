"use client";

import { useState } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { useLocale } from "@/lib/locale";

export function SignOut({ className }: { className?: string }) {
  const locale = useLocale();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function leave() {
    if (pending) return;
    setPending(true);
    setFailed(false);
    delete document.body.dataset.menu;
    try {
      const response = await fetch("/api/portal/auth/logout", {
        method: "POST",
        headers: { "x-csrf-token": csrf() },
      });
      if (!response.ok) {
        setPending(false);
        setFailed(true);
        return;
      }
      window.location.assign("/login");
    } catch {
      setPending(false);
      setFailed(true);
    }
  }

  return (
    <div>
      <button
        type="button"
        data-testid="log-out"
        className={
          className ?? "flex min-h-11 w-full items-center rounded-full px-3 font-body text-sm"
        }
        disabled={pending}
        onClick={() => {
          void leave();
        }}
      >
        {screenCopy(locale, "log_out")}
      </button>
      {failed ? (
        <p className="px-3 font-body text-sm">{screenCopy(locale, "action_failed")}</p>
      ) : null}
    </div>
  );
}
