"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { useLocale } from "@/lib/locale";

type Saved = {
  id: string;
  name: string;
  note: string | null;
  consentSource: string;
};

export function ChatDetails({
  conversationId,
  peer,
  contact,
  archived,
  open,
  onClose,
  onSaved,
}: {
  conversationId: string;
  peer: string;
  contact: Saved | null;
  archived: boolean;
  open: boolean;
  onClose: () => void;
  onSaved: (next: { name: string; contact: Saved | null; archived: boolean }) => void;
}) {
  const locale = useLocale();
  const text = (id: Parameters<typeof screenCopy>[1]) => screenCopy(locale, id);
  const router = useRouter();
  const close = useRef<HTMLButtonElement>(null);
  const [name, setName] = useState(contact?.name ?? "");
  const [note, setNote] = useState(contact?.note ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (open) close.current?.focus();
  }, [open]);

  async function saveContact() {
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setError(text("add_name"));
      return;
    }
    setBusy(true);
    setError("");
    const body = {
      name: trimmed,
      number: peer,
      consentSource: contact?.consentSource ?? "existing_customer",
      ...(note.trim().length > 0 ? { consentNote: note.trim() } : {}),
    };
    const path = contact ? `/api/portal/contacts/${contact.id}` : "/api/portal/contacts";
    const response = await fetch(path, {
      method: contact ? "PATCH" : "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: JSON.stringify(body),
    });
    setBusy(false);
    if (!response.ok) {
      setError(text("contact_not_saved"));
      return;
    }
    const payload = (await response.json()) as {
      data?: { id: string; name: string; consentNote: string | null; consentSource: string };
    };
    const saved = payload.data;
    if (!saved) return;
    onSaved({
      name: saved.name,
      contact: {
        id: saved.id,
        name: saved.name,
        note: saved.consentNote,
        consentSource: saved.consentSource,
      },
      archived,
    });
    window.dispatchEvent(new CustomEvent("gcho-live"));
  }

  async function removeContact() {
    if (!contact) return;
    setBusy(true);
    const response = await fetch(`/api/portal/contacts/${contact.id}`, {
      method: "DELETE",
      headers: { "x-csrf-token": csrf() },
    });
    setBusy(false);
    if (!response.ok) {
      setError(text("contact_not_deleted"));
      return;
    }
    setName("");
    setNote("");
    setConfirming(false);
    onSaved({ name: "", contact: null, archived });
    window.dispatchEvent(new CustomEvent("gcho-live"));
  }

  async function toggleArchive() {
    setBusy(true);
    const response = await fetch(`/api/portal/conversations/${conversationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: JSON.stringify({ archived: !archived }),
    });
    setBusy(false);
    if (!response.ok) {
      setError(text("chat_not_updated"));
      return;
    }
    onSaved({ name, contact, archived: !archived });
    window.dispatchEvent(new CustomEvent("gcho-live"));
    if (!archived) router.push("/");
  }

  return (
    <aside
      id="chat-details"
      className="chat-details flex min-h-0 flex-col gap-3 overflow-auto bg-paper px-5 py-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-3xl leading-tight">
          {name.trim().length > 0 ? name : text("details")}
        </h2>
        <button
          ref={close}
          className="min-h-11 shrink-0 font-body text-sm"
          type="button"
          onClick={onClose}
        >
          {text("close")}
        </button>
      </div>
      <p className="font-mono text-sm text-ink/70">{peer}</p>
      <label className="mt-2 grid gap-1 font-body text-sm">
        {text("name_label")}
        <input
          className="min-h-11 rounded-2xl border border-ink/15 bg-paper px-3"
          value={name}
          maxLength={80}
          onChange={(event) => setName(event.target.value)}
        />
      </label>
      <label className="grid gap-1 font-body text-sm">
        {text("note_label")}
        <textarea
          className="min-h-24 rounded-2xl border border-ink/15 bg-paper px-3 py-2"
          value={note}
          maxLength={200}
          onChange={(event) => setNote(event.target.value)}
        />
      </label>
      <button
        className="mt-2 min-h-11 w-full rounded-full bg-ink px-4 font-body text-sm text-paper"
        type="button"
        disabled={busy}
        onClick={() => void saveContact()}
      >
        {contact ? text("update_contact") : text("save_contact")}
      </button>
      <button
        className="min-h-11 w-full rounded-full border border-ink/20 px-4 font-body text-sm"
        type="button"
        disabled={busy}
        onClick={() => void toggleArchive()}
      >
        {text(archived ? "unarchive_chat" : "archive_chat")}
      </button>
      <p className="font-body text-sm text-ink/70">{text("archive_help")}</p>
      {contact && !confirming ? (
        <button
          className="min-h-11 w-full rounded-full border border-signal px-4 font-body text-sm text-ink"
          type="button"
          disabled={busy}
          onClick={() => setConfirming(true)}
        >
          {text("delete_contact")}
        </button>
      ) : null}
      {contact && confirming ? (
        <div className="grid gap-2">
          <p className="font-body text-sm">{text("confirm_delete")}</p>
          <button
            className="min-h-11 w-full rounded-full border border-signal px-4 font-body text-sm text-ink"
            type="button"
            disabled={busy}
            onClick={() => void removeContact()}
          >
            {text("confirm")}
          </button>
          <button
            className="min-h-11 w-full rounded-full border border-ink/20 px-4 font-body text-sm"
            type="button"
            onClick={() => setConfirming(false)}
          >
            {text("cancel")}
          </button>
        </div>
      ) : null}
      {error.length > 0 ? <p className="notice font-body text-sm">{error}</p> : null}
    </aside>
  );
}
