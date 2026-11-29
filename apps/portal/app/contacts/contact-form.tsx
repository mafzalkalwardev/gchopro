"use client";

import { csrf } from "@/lib/csrf";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { useLocale } from "@/lib/locale";

const SOURCES = [
  ["existing_customer", "Existing customer"],
  ["verbal", "Verbal"],
  ["written", "Written"],
  ["web_form", "Web form"],
  ["imported_with_consent", "Imported with consent"],
  ["other", "Other"],
] as const;

export type SavedContact = {
  id: string;
  name: string;
  number: string;
  consentSource: string;
  consentNote: string | null;
  consentAt: string | null;
  tags: string[];
};

function optedOutNote(): string {
  const numbers = new URLSearchParams(window.location.search).get("optedOut");
  if (numbers === null || numbers.length === 0) return "";
  return `Opted out: ${numbers}`;
}

function useOptedOutNote(): string {
  return useSyncExternalStore(
    () => () => undefined,
    optedOutNote,
    () => "",
  );
}

async function sendContact(
  path: string,
  method: "POST" | "PATCH",
  body: Record<string, unknown>,
): Promise<string | null> {
  const response = await fetch(path, {
    method,
    headers: { "content-type": "application/json", "x-csrf-token": csrf() },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    const payload = (await response.json()) as { message?: string };
    return payload.message ?? "The contact was not saved.";
  }
  window.location.reload();
  return null;
}

function Fields({ contact, numberLocked }: { contact?: SavedContact; numberLocked?: string }) {
  const number = numberLocked ?? contact?.number ?? "";
  return (
    <>
      <label className="grid gap-1 font-body text-sm">
        Name
        <input
          className="w-full border border-ink bg-paper px-3"
          name="name"
          defaultValue={contact?.name ?? ""}
          autoComplete="name"
          required
        />
      </label>
      <label className="grid gap-1 font-body text-sm">
        Number
        <input
          className="w-full border border-ink bg-paper px-3 font-mono"
          name="number"
          defaultValue={number}
          readOnly={numberLocked !== undefined}
          autoComplete="tel"
          required
        />
      </label>
      <label className="grid gap-1 font-body text-sm">
        Consent
        <select
          className="w-full border border-ink bg-paper px-3"
          name="consentSource"
          defaultValue={contact?.consentSource ?? "existing_customer"}
          required
        >
          {SOURCES.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="grid gap-1 font-body text-sm">
        Consent note
        <input
          className="w-full border border-ink bg-paper px-3"
          name="consentNote"
          defaultValue={contact?.consentNote ?? ""}
        />
      </label>
    </>
  );
}

export function ContactForm({ embedded = false }: { embedded?: boolean }) {
  const [error, setError] = useState("");
  const note = useOptedOutNote();

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const noteValue = String(form.get("consentNote") ?? "");
    const message = await sendContact("/api/portal/contacts", "POST", {
      name: String(form.get("name") ?? ""),
      number: String(form.get("number") ?? ""),
      consentSource: String(form.get("consentSource") ?? ""),
      consentNote: noteValue.length > 0 ? noteValue : undefined,
    });
    if (message !== null) setError(message);
  }

  async function upload(file: File) {
    const text = await file.text();
    const response = await fetch("/api/portal/contacts/import", {
      method: "POST",
      headers: { "content-type": "text/csv", "x-csrf-token": csrf() },
      body: text,
    });
    if (!response.ok) {
      setError("The file was not imported.");
      return;
    }
    const payload = (await response.json()) as { data?: { optedOutNumbers?: string[] } };
    const numbers = payload.data?.optedOutNumbers ?? [];
    const next = new URL(window.location.href);
    if (numbers.length > 0) next.searchParams.set("optedOut", numbers.join(","));
    else next.searchParams.delete("optedOut");
    window.location.assign(`${next.pathname}${next.search}`);
  }

  return (
    <div className={embedded ? "mt-4 grid max-w-xl gap-6" : "mt-8 grid max-w-xl gap-8"}>
      <form
        className="grid gap-3"
        method="post"
        action="/api/portal/contacts"
        onSubmit={(event) => void save(event)}
      >
        <input type="hidden" name="next" value="/contacts" />
        {embedded ? null : <h2 className="font-display text-2xl">Save a contact</h2>}
        <Fields />
        <button className="mt-1 w-full bg-ink font-body text-paper" type="submit">
          Save contact
        </button>
      </form>
      <label className="grid gap-2 font-body text-sm">
        CSV import
        <input
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
      </label>
      {note.length > 0 ? <p className="font-body text-sm">{note}</p> : null}
      {error.length > 0 ? <p className="font-body text-sm notice">{error}</p> : null}
    </div>
  );
}

export function ContactEditor({ contact }: { contact: SavedContact }) {
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const noteValue = String(form.get("consentNote") ?? "");
    const message = await sendContact(`/api/portal/contacts/${contact.id}`, "PATCH", {
      name: String(form.get("name") ?? ""),
      number: String(form.get("number") ?? ""),
      consentSource: String(form.get("consentSource") ?? ""),
      consentNote: noteValue.length > 0 ? noteValue : undefined,
      consentAt: contact.consentAt ?? undefined,
      tags: contact.tags,
    });
    if (message !== null) setError(message);
  }

  return (
    <form
      className="grid gap-3"
      method="post"
      action={`/api/portal/contacts/${contact.id}`}
      onSubmit={(event) => void save(event)}
    >
      <input type="hidden" name="next" value="/contacts" />
      {contact.consentAt ? (
        <input type="hidden" name="consentAt" value={contact.consentAt} />
      ) : null}
      {contact.tags.map((tag) => (
        <input key={tag} type="hidden" name="tags" value={tag} />
      ))}
      <Fields contact={contact} />
      <button className="mt-1 w-full bg-ink font-body text-paper md:w-fit" type="submit">
        Save
      </button>
      {error.length > 0 ? <p className="font-body text-sm notice">{error}</p> : null}
    </form>
  );
}

export function SavePeerContact({
  number,
  heading = true,
  returnTo = "/contacts",
}: {
  number: string;
  heading?: boolean;
  returnTo?: string;
}) {
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const noteValue = String(form.get("consentNote") ?? "");
    const message = await sendContact("/api/portal/contacts", "POST", {
      name: String(form.get("name") ?? ""),
      number,
      consentSource: String(form.get("consentSource") ?? ""),
      consentNote: noteValue.length > 0 ? noteValue : undefined,
    });
    if (message !== null) setError(message);
  }

  if (number.length === 0) return null;

  return (
    <form
      className="mt-4 grid max-w-xl gap-3"
      method="post"
      action="/api/portal/contacts"
      onSubmit={(event) => void save(event)}
    >
      <input type="hidden" name="next" value={returnTo} />
      {heading ? <h2 className="font-display text-2xl">Save contact</h2> : null}
      <Fields numberLocked={number} />
      <button className="mt-1 w-full bg-ink font-body text-paper" type="submit">
        Save contact
      </button>
      {error.length > 0 ? <p className="font-body text-sm notice">{error}</p> : null}
    </form>
  );
}

export function ContactDirectory({
  contacts,
  searchLabel,
  createLabel,
  editLabel,
}: {
  contacts: SavedContact[];
  searchLabel: string;
  createLabel: string;
  editLabel: string;
}) {
  const locale = useLocale();
  const [query, setQuery] = useState("");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const needle = query.trim().toLowerCase();
  const rows =
    needle.length === 0
      ? contacts
      : contacts.filter((contact) => {
          const name = contact.name.toLowerCase();
          const number = contact.number.toLowerCase();
          return name.includes(needle) || number.includes(needle);
        });

  return (
    <div className="mt-6 max-w-xl">
      <input
        className="min-h-11 w-full rounded-full border border-ink/20 bg-paper px-4 font-body text-sm"
        aria-label={searchLabel}
        placeholder={searchLabel}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button
        className="mt-3 flex min-h-11 w-full items-center justify-center rounded-full bg-ink px-4 font-body text-sm text-paper"
        type="button"
        onClick={() => setCreating((open) => !open)}
      >
        {createLabel}
      </button>
      {creating ? <ContactForm embedded /> : null}
      {contacts.length === 0 ? (
        <p className="mt-6 font-body text-sm">{screenCopy(locale, "no_contacts")}</p>
      ) : rows.length === 0 ? (
        <p className="mt-6 font-body text-sm">{screenCopy(locale, "no_matches")}</p>
      ) : null}
      <ul className="mt-4">
        {rows.map((contact) => (
          <li key={contact.id} className="border-b border-ink/15 py-2">
            <div className="flex min-h-11 items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-body">{contact.name}</span>
                <span className="block truncate font-mono text-sm text-ink/70">
                  {contact.number}
                </span>
              </span>
              <button
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink/20"
                type="button"
                aria-label={`${editLabel} ${contact.name}`}
                onClick={() =>
                  setEditing((current) => (current === contact.id ? null : contact.id))
                }
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M4 20h4l10.2-10.2-4-4L4 16z"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                  <path d="M12.2 5.8l4 4" stroke="currentColor" strokeWidth="1.6" />
                </svg>
              </button>
            </div>
            {editing === contact.id ? <ContactEditor contact={contact} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
