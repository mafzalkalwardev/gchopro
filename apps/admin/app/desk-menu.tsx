"use client";

import { useEffect, useRef, useState } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { useLocale } from "@/lib/locale";

export function DeskMenu() {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  function close() {
    setOpen(false);
    delete document.body.dataset.menu;
  }

  function toggle() {
    const next = !open;
    setOpen(next);
    if (next) document.body.dataset.menu = "open";
    else delete document.body.dataset.menu;
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        button.current?.focus();
      }
    };
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest(".rail a")) close();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    document.querySelector<HTMLElement>(".rail a")?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
    };
  }, [open]);

  return (
    <button
      ref={button}
      className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-ink/20 md:hidden"
      type="button"
      aria-label={open ? screenCopy(locale, "close_menu") : screenCopy(locale, "menu")}
      aria-expanded={open}
      onClick={toggle}
    >
      <svg width="18" height="14" viewBox="0 0 18 14" aria-hidden="true">
        <path d="M0 1h18M0 7h18M0 13h18" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </button>
  );
}
