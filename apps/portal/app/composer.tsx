"use client";

import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { useLocale } from "@/lib/locale";
import { shrinkPicture } from "./shrink-picture";

type Payload = {
  error?: string;
  message?: string;
  data?: {
    text?: string;
    segments?: number;
    encoding?: string;
    preview?: { segments?: number; encoding?: string };
    conversationId?: string;
    message?: { conversationId?: string };
  };
};

export function Composer({
  to,
  returnTo = "/",
  initialTo,
}: {
  to?: string;
  returnTo?: string;
  initialTo?: string;
}) {
  const locale = useLocale();
  const [body, setBody] = useState("");
  const [picture, setPicture] = useState("");
  const [chips, setChips] = useState<string[]>(
    initialTo && initialTo.trim().length > 0 ? [initialTo.trim()] : [],
  );
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const text = (id: Parameters<typeof screenCopy>[1]) => screenCopy(locale, id);

  function numbers(): string[] {
    if (to !== undefined) return [to];
    const pending = draft.trim();
    const all = pending.length > 0 && !chips.includes(pending) ? [...chips, pending] : chips;
    return all;
  }

  function addChip(raw: string) {
    const next = raw.trim().replace(/,$/u, "");
    if (next.length === 0 || chips.includes(next)) {
      setDraft("");
      return;
    }
    setChips((current) => [...current, next]);
    setDraft("");
  }

  function onToKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addChip(draft);
      return;
    }
    if (event.key === "Backspace" && draft.length === 0) {
      setChips((current) => current.slice(0, -1));
    }
  }

  function payload(peer: string) {
    const caption = body.trim();
    return {
      to: peer,
      body: caption.length > 0 ? caption : picture.length > 0 ? "Picture" : "",
      ...(picture.length > 0 ? { mediaType: "image/jpeg" as const, media: picture } : {}),
    };
  }

  async function post(path: string, bodyJson: unknown): Promise<Payload> {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: JSON.stringify(bodyJson),
    });
    return (await response.json()) as Payload;
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    const recipients = numbers();
    if (recipients.length === 0) {
      setError(text("add_number"));
      return;
    }
    if (recipients.length > 1 && picture.length > 0) {
      setError(text("picture_one"));
      return;
    }
    setBusy(true);
    try {
      if (recipients.length === 1) {
        const result = await post("/api/portal/messages", payload(recipients[0] ?? ""));
        if (result.error) {
          setError(result.message ?? text("message_rejected"));
          return;
        }
        const id = result.data?.conversationId ?? result.data?.message?.conversationId;
        setBody("");
        setPicture("");
        if (to !== undefined) {
          window.dispatchEvent(new CustomEvent("gcho-live"));
          return;
        }
        if (id) router.push(`/c/${id}`);
        return;
      }
      const result = await post("/api/portal/group-sends", {
        recipients,
        body,
      });
      const group = result.data as { id?: string } | undefined;
      if (result.error || group?.id === undefined) {
        setError(result.message ?? text("group_rejected"));
        return;
      }
      router.push(`/groups/sends/${group.id}`);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className={to === undefined ? "flex h-full min-h-0 flex-1 flex-col" : "grid content-start"}
      method="post"
      action="/api/portal/messages"
      onSubmit={(event) => void send(event)}
    >
      <input type="hidden" name="next" value={returnTo} />
      {to === undefined ? (
        <label className="flex min-h-11 flex-wrap items-center gap-2 border-b border-ink/15 px-1 py-2 font-body text-sm">
          <span>{text("to_label")}</span>
          {chips.map((chip) => (
            <button
              key={chip}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-ink/10 px-3 font-mono text-sm"
              type="button"
              aria-label={`${text("remove")} ${chip}`}
              onClick={() => setChips((current) => current.filter((item) => item !== chip))}
            >
              {chip}
              <span aria-hidden="true">×</span>
            </button>
          ))}
          <input
            className="min-h-11 min-w-40 flex-1 border-0 bg-transparent px-1 font-mono outline-none"
            name="to"
            value={draft}
            placeholder={text("number_hint")}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onToKeyDown}
            required={chips.length === 0}
          />
        </label>
      ) : (
        <input type="hidden" name="to" value={to} />
      )}
      <div className={to === undefined ? "mt-auto border-t border-ink/15 pt-3" : ""}>
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid min-w-0 flex-1">
            <span className="sr-only">{text("message_label")}</span>
            <textarea
              className="min-h-11 rounded-3xl border border-ink/20 bg-paper px-4 py-2"
              name="body"
              rows={1}
              placeholder={text("text_message")}
              value={body}
              onChange={(event) => setBody(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey) return;
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }}
              required={picture.length === 0}
            />
          </label>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-full border border-ink/20 px-3 font-body text-sm">
            {text("picture")}
            <input
              className="sr-only"
              type="file"
              accept="image/*"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                void shrinkPicture(file)
                  .then(setPicture)
                  .catch(() => setError(text("picture_failed")));
              }}
            />
          </label>
          <button
            className="min-h-11 rounded-full bg-ink px-5 font-body text-sm text-paper"
            type="submit"
            disabled={busy}
          >
            {text("send")}
          </button>
        </div>
        {picture.length > 0 ? (
          <img
            className="mt-2 max-h-32 rounded-2xl"
            alt={text("picture_to_send")}
            src={`data:image/jpeg;base64,${picture}`}
          />
        ) : null}
        {error.length > 0 ? <p className="notice mt-2 font-body text-sm">{error}</p> : null}
      </div>
    </form>
  );
}
