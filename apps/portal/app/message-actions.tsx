"use client";

import { useState } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { useLocale } from "@/lib/locale";

function hanShare(text: string): number {
  const marks = text.match(/\p{Script=Han}/gu);
  if (marks === null || text.length === 0) return 0;
  return marks.length / text.length;
}

function sideFor(
  locale: string,
  original: string,
  translated: string | null,
  preferred: "original" | "translated",
): "original" | "translated" {
  if (translated === null || translated === original) return "original";
  const originalHan = hanShare(original);
  const translatedHan = hanShare(translated);
  if (originalHan === translatedHan) return preferred;
  if (locale === "zh-CN") return translatedHan > originalHan ? "translated" : "original";
  return originalHan < translatedHan ? "translated" : "original";
}

export function TranslationToggle(props: {
  original: string;
  translated: string | null;
  preferred: "original" | "translated";
  unavailable: boolean;
}) {
  const locale = useLocale();
  const chosen = sideFor(locale, props.original, props.translated, props.preferred);
  const [side, setSide] = useState(chosen);
  const [seen, setSeen] = useState(locale);
  if (seen !== locale) {
    setSeen(locale);
    setSide(chosen);
  }
  const same = props.translated === null || props.translated === props.original;
  const showing = same ? "original" : side;
  const text =
    showing === "translated" && props.translated !== null ? props.translated : props.original;
  const selected = "border border-ink bg-ink px-3 font-mono text-xs text-paper";
  const idle = "border border-ink/30 bg-paper px-3 font-mono text-xs";
  return (
    <>
      <p className="mt-2 whitespace-pre-wrap font-body">{text}</p>
      {props.unavailable ? (
        <p className="notice mt-2 font-body text-sm">
          {screenCopy(locale, "translation_unavailable")}
        </p>
      ) : null}
      {same ? null : (
        <div className="mt-2 flex gap-3">
          <button
            className={showing === "original" ? selected : idle}
            type="button"
            aria-pressed={showing === "original"}
            onClick={() => setSide("original")}
          >
            {screenCopy(locale, "original")}
          </button>
          <button
            className={showing === "translated" ? selected : idle}
            type="button"
            aria-pressed={showing === "translated"}
            onClick={() => setSide("translated")}
          >
            {screenCopy(locale, "translated")}
          </button>
        </div>
      )}
    </>
  );
}

export function SendOriginal({ id, onError }: { id: string; onError?: (message: string) => void }) {
  const locale = useLocale();
  return (
    <button
      className="mt-2 border border-ink/30 px-3 font-body text-sm"
      type="button"
      onClick={() => {
        void fetch(`/api/portal/messages/${id}/original`, {
          method: "POST",
          headers: { "x-csrf-token": csrf() },
        }).then((response) => {
          if (!response.ok) {
            onError?.(screenCopy(locale, "action_failed"));
            return;
          }
          if (document.querySelector("[data-live]")) {
            window.dispatchEvent(new CustomEvent("gcho-live"));
            return;
          }
          window.location.reload();
        });
      }}
    >
      {screenCopy(locale, "send_original")}
    </button>
  );
}

export function CancelButton({
  id,
  returnTo = "/",
  onError,
}: {
  id: string;
  returnTo?: string;
  onError?: (message: string) => void;
}) {
  const locale = useLocale();
  return (
    <form
      method="post"
      action={`/api/portal/messages/${id}/cancel`}
      onSubmit={(event) => {
        event.preventDefault();
        void fetch(`/api/portal/messages/${id}/cancel`, {
          method: "POST",
          headers: { "x-csrf-token": csrf() },
        }).then((response) => {
          if (!response.ok) {
            onError?.(screenCopy(locale, "action_failed"));
            return;
          }
          if (document.querySelector("[data-live]")) {
            window.dispatchEvent(new CustomEvent("gcho-live"));
            return;
          }
          window.location.assign(returnTo);
        });
      }}
    >
      <input type="hidden" name="next" value={returnTo} />
      <button className="mt-2 border border-ink/30 px-3 font-mono text-xs" type="submit">
        {screenCopy(locale, "cancel")}
      </button>
    </form>
  );
}
