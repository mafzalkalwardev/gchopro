"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { useLocale } from "@/lib/locale";
import { initials } from "@/lib/initials";
import { Composer } from "./composer";
import { ChatDetails } from "./chat-details";
import { ThreadTape, type TapeMessage } from "./thread-tape";

type Saved = {
  id: string;
  name: string;
  note: string | null;
  consentSource: string;
};

export function ThreadView({
  id,
  peer,
  contact,
  archived,
  optedOut,
  canSend,
  messages,
}: {
  id: string;
  peer: string;
  contact: Saved | null;
  archived: boolean;
  optedOut: boolean;
  canSend: boolean;
  messages: TapeMessage[];
}) {
  const locale = useLocale();
  const router = useRouter();
  const [saved, setSaved] = useState(contact);
  const [stored, setStored] = useState(archived);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const title = saved?.name && saved.name.length > 0 ? saved.name : peer;
  const mark = initials(title);

  async function archiveChat() {
    setBusy(true);
    const response = await fetch(`/api/portal/conversations/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: JSON.stringify({ archived: !stored }),
    });
    setBusy(false);
    if (!response.ok) {
      setError(screenCopy(locale, "chat_not_updated"));
      return;
    }
    setError("");
    const next = !stored;
    setStored(next);
    window.dispatchEvent(new CustomEvent("gcho-live"));
    if (next) router.push("/");
  }

  return (
    <div className="thread-shell" data-details={open ? "open" : "closed"}>
      <div className="thread-main grid h-full min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)_auto]">
        <header className="flex flex-wrap items-center gap-2 px-4 pb-2 pt-4">
          <button
            className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left"
            type="button"
            aria-expanded={open}
            aria-controls="chat-details"
            onClick={() => setOpen((value) => !value)}
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink/10 font-body text-sm">
              {mark}
            </span>
            <span className="min-w-0">
              <h1
                className={`block truncate text-lg ${title === peer ? "font-mono" : "font-display"}`}
              >
                {title}
              </h1>
              {title !== peer ? (
                <span className="block truncate font-mono text-sm text-ink/70">{peer}</span>
              ) : null}
            </span>
          </button>
          <button
            className="min-h-11 shrink-0 rounded-full border border-ink/20 px-3 font-body text-sm"
            type="button"
            aria-expanded={open}
            aria-controls="chat-details"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? screenCopy(locale, "close") : screenCopy(locale, "details")}
          </button>
          <button
            className="min-h-11 shrink-0 rounded-full border border-ink/20 px-3 font-body text-sm"
            type="button"
            disabled={busy}
            onClick={() => void archiveChat()}
          >
            {screenCopy(locale, stored ? "unarchive_chat" : "archive_chat")}
          </button>
        </header>
        {error.length > 0 ? <p className="notice mx-4 font-body text-sm">{error}</p> : null}
        <div className="flex min-h-0 flex-col px-3">
          {optedOut ? (
            <p className="mt-4 max-w-lg border border-signal px-4 py-3 font-body">
              {screenCopy(locale, "opted_out")}
            </p>
          ) : null}
          <ThreadTape id={id} messages={messages} />
        </div>
        {canSend ? (
          <div className="px-4 pb-3">
            <Composer to={peer} returnTo={`/c/${id}`} />
          </div>
        ) : null}
      </div>
      <ChatDetails
        conversationId={id}
        peer={peer}
        contact={saved}
        archived={stored}
        open={open}
        onClose={() => setOpen(false)}
        onSaved={(next) => {
          setSaved(next.contact);
          setStored(next.archived);
        }}
      />
    </div>
  );
}
