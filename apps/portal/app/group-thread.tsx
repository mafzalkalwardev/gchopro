"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { initials } from "@/lib/initials";
import { watchLive } from "@/lib/live";
import { useLocale } from "@/lib/locale";

type Member = { name: string; number: string };

type GroupMessage = {
  id: string;
  body: string;
  at: string;
  recipientCount: number;
  blockedCount: number;
  status: string;
};

function chronological(rows: GroupMessage[]): GroupMessage[] {
  return [...rows].sort((left, right) => left.at.localeCompare(right.at));
}

function stamp(at: string): string {
  return new Date(at).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
}

function delivery(message: GroupMessage, people: string, stopped: string, blocked: string): string {
  if (message.status === "cancelled") return `${stamp(message.at)} · ${stopped}`;
  if (message.blockedCount > 0) {
    return `${stamp(message.at)} · ${people}, ${message.blockedCount} ${blocked}`;
  }
  return `${stamp(message.at)} · ${people}`;
}

export function GroupThread({
  groupId,
  name,
  members,
  canSend,
  messages,
}: {
  groupId: string;
  name: string;
  members: Member[];
  canSend: boolean;
  messages: GroupMessage[];
}) {
  const locale = useLocale();
  const copy = (id: Parameters<typeof screenCopy>[1]) => screenCopy(locale, id);
  const [rows, setRows] = useState(() => chronological(messages));
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const people = members
    .map((member) => (member.name.trim().length > 0 ? member.name : member.number))
    .filter((label) => label.length > 0);

  useEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const onScroll = () => {
      stick.current = node.scrollHeight - node.scrollTop - node.clientHeight < 80;
    };
    node.addEventListener("scroll", onScroll, { passive: true });
    return () => node.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const node = scroller.current;
    if (node && stick.current) node.scrollTop = node.scrollHeight;
  }, [rows.length]);

  useEffect(() => {
    const load = () => {
      void fetch(`/api/portal/groups/${groupId}/chat`, { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .then((body: { data?: { messages?: GroupMessage[] } } | null) => {
          const next = body?.data?.messages;
          if (next) setRows(chronological(next));
          else setError(screenCopy(locale, "action_failed"));
        })
        .catch(() => setError(screenCopy(locale, "action_failed")));
    };
    load();
    return watchLive(load);
  }, [groupId, locale]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = text.trim();
    if (body.length === 0 || busy || !canSend || members.length === 0) return;
    setBusy(true);
    setError("");
    const response = await fetch("/api/portal/group-sends", {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: JSON.stringify({
        groupId,
        name,
        body,
        idempotencyKey: crypto.randomUUID(),
      }),
    });
    setBusy(false);
    if (!response.ok) {
      setError(copy("not_sent"));
      return;
    }
    setText("");
    window.dispatchEvent(new CustomEvent("gcho-live"));
  }

  function onKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  return (
    <div className="thread-main grid h-full min-h-0 min-w-0 grid-rows-[auto_minmax(0,1fr)_auto]">
      <header className="px-4 pb-2 pt-4">
        <div className="flex min-h-11 items-center gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink/10 font-body text-sm">
            {initials(name)}
          </span>
          <span className="min-w-0">
            <h1 className="block truncate font-display text-lg">{name}</h1>
            <span className="block truncate font-body text-sm text-ink/70">
              {people.length > 0 ? people.join(", ") : copy("no_members")}
            </span>
          </span>
        </div>
        <p className="mt-2 font-body text-sm text-ink/70">{copy("group_hint")}</p>
      </header>
      <div ref={scroller} className="thread-scroll min-h-0 overflow-y-auto px-3">
        <ol className="flex flex-col gap-3 px-2 py-4">
          {rows.length === 0 ? (
            <li className="font-body text-sm text-ink/70">{copy("no_group_messages")}</li>
          ) : (
            rows.map((message) => (
              <li key={message.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-3xl bg-ink px-4 py-3 text-paper">
                  <p className="whitespace-pre-wrap font-body">{message.body}</p>
                  <p className="mt-1 font-body text-xs text-paper/80">
                    {delivery(
                      message,
                      message.recipientCount === 1
                        ? copy("one_person")
                        : copy("people_count").replace("{count}", String(message.recipientCount)),
                      copy("cancel"),
                      copy("blocked"),
                    )}
                  </p>
                </div>
              </li>
            ))
          )}
        </ol>
      </div>
      {canSend && members.length > 0 ? (
        <form className="px-4 pb-3" onSubmit={(event) => void send(event)}>
          <div className="flex items-end gap-2 border-t border-ink/15 pt-3">
            <label className="min-w-0 flex-1">
              <span className="sr-only">{copy("text_message")}</span>
              <textarea
                className="min-h-11 w-full resize-none border border-ink/20 bg-paper px-3 py-2 font-body"
                rows={2}
                value={text}
                maxLength={2000}
                placeholder={copy("text_message")}
                onChange={(event) => setText(event.target.value)}
                onKeyDown={onKey}
              />
            </label>
            <button
              className="min-h-11 rounded-full bg-ink px-5 font-body text-sm text-paper"
              type="submit"
              disabled={busy}
            >
              {copy("send")}
            </button>
          </div>
          {error.length > 0 ? <p className="notice mt-2 font-body text-sm">{error}</p> : null}
        </form>
      ) : (
        <p className="px-4 pb-4 font-body text-sm text-ink/70">
          {members.length === 0 ? copy("add_members") : copy("sending_off")}
        </p>
      )}
    </div>
  );
}
