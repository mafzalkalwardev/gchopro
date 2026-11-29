"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { useLocale } from "@/lib/locale";
import { watchLive } from "@/lib/live";
import { CancelButton, SendOriginal, TranslationToggle } from "./message-actions";

export type TapeMessage = {
  id: string;
  direction: string;
  status: string;
  holdReason: string | null;
  blockReason: string | null;
  failureName: string | null;
  createdAt?: string;
  sentAt?: string | null;
  receivedAt?: string | null;
  original: string;
  translated: string | null;
  preferred: "original" | "translated";
  translationUnavailable: boolean;
  hasMedia?: boolean;
};

function when(message: TapeMessage): string {
  const raw =
    message.direction === "in"
      ? (message.receivedAt ?? message.createdAt)
      : (message.sentAt ?? message.createdAt);
  if (!raw) return message.status;
  const stamp = new Date(raw).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const quiet =
    message.status === "sent" || message.status === "delivered" || message.status === "received";
  return quiet ? stamp : `${stamp} · ${message.status}`;
}

function Picture({ id, lazy }: { id: string; lazy: boolean }) {
  const locale = useLocale();
  const text = (key: Parameters<typeof screenCopy>[1]) => screenCopy(locale, key);
  const [open, setOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const opener = useRef<HTMLButtonElement>(null);
  const zoomNow = useRef(1);
  const close = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const src = `/api/portal/messages/${id}/media`;

  function shut() {
    setOpen(false);
    setZoom(1);
  }

  function stepZoom(delta: number) {
    setZoom((value) => {
      const next = Math.round((value + delta) * 4) / 4;
      return Math.min(4, Math.max(1, next));
    });
  }

  useEffect(() => {
    zoomNow.current = zoom;
  }, [zoom]);

  useEffect(() => {
    if (!open) return;
    const returnFocus = opener.current;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const hidden: HTMLElement[] = [];
    for (const child of document.body.children) {
      if (child === dialog.current || !(child instanceof HTMLElement)) continue;
      if (!child.hasAttribute("inert")) {
        child.setAttribute("inert", "");
        hidden.push(child);
      }
    }
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") shut();
      if (event.key === "+" || event.key === "=") stepZoom(0.25);
      if (event.key === "-" || event.key === "_") stepZoom(-0.25);
      if (event.key !== "Tab" || dialog.current === null) return;
      const nodes = [
        ...dialog.current.querySelectorAll<HTMLElement>("a[href], button:not(:disabled)"),
      ];
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (first === undefined || last === undefined) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const node = frame.current;
    const onWheel = (event: WheelEvent) => {
      if (zoomNow.current > 1) return;
      event.preventDefault();
      stepZoom(event.deltaY < 0 ? 0.25 : -0.25);
    };
    window.addEventListener("keydown", onKey);
    node?.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      document.body.style.overflow = previous;
      for (const child of hidden) child.removeAttribute("inert");
      window.removeEventListener("keydown", onKey);
      node?.removeEventListener("wheel", onWheel);
      returnFocus?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={opener}
        className="mb-2 block aspect-[4/3] w-full cursor-zoom-in overflow-hidden rounded-2xl p-0"
        type="button"
        aria-label={text("open_picture")}
        onClick={() => setOpen(true)}
      >
        <img
          className="h-full max-h-72 w-full rounded-2xl object-contain"
          alt=""
          src={src}
          loading={lazy ? "lazy" : "eager"}
        />
      </button>
      {open
        ? createPortal(
            <div
              ref={dialog}
              className="fixed inset-0 z-[80] grid place-items-center bg-ink/80 p-4"
              role="dialog"
              aria-modal="true"
              aria-label={text("picture")}
              onClick={shut}
            >
              <div
                className="grid max-h-full w-full max-w-4xl gap-3"
                onClick={(event) => event.stopPropagation()}
              >
                <div ref={frame} className="max-h-[80dvh] overflow-auto">
                  <img
                    className="mx-auto select-none"
                    alt={text("picture")}
                    src={src}
                    draggable={false}
                    style={
                      zoom === 1
                        ? { maxHeight: "80dvh", maxWidth: "100%", width: "auto" }
                        : { width: `${zoom * 100}%`, maxWidth: "none", height: "auto" }
                    }
                    onDoubleClick={() => setZoom((value) => (value === 1 ? 2 : 1))}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-paper px-3 font-body text-sm text-paper disabled:opacity-40"
                    type="button"
                    aria-label={text("zoom_out")}
                    disabled={zoom <= 1}
                    onClick={() => stepZoom(-0.25)}
                  >
                    −
                  </button>
                  <span className="min-w-14 text-center font-mono text-sm text-paper">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-paper px-3 font-body text-sm text-paper disabled:opacity-40"
                    type="button"
                    aria-label={text("zoom_in")}
                    disabled={zoom >= 4}
                    onClick={() => stepZoom(0.25)}
                  >
                    +
                  </button>
                  <a
                    className="inline-flex min-h-11 items-center rounded-full bg-paper px-4 font-body text-sm text-ink"
                    href={`${src}?download=1`}
                    download="picture.jpg"
                  >
                    {text("download")}
                  </a>
                  <button
                    ref={close}
                    className="min-h-11 rounded-full border border-paper px-4 font-body text-sm text-paper"
                    type="button"
                    onClick={shut}
                  >
                    {text("close")}
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )
        : null}
    </>
  );
}

function pending(message: TapeMessage): boolean {
  return (
    message.status === "queued" ||
    message.status === "dispatched" ||
    message.status === "held" ||
    message.status === "scheduled"
  );
}

async function loadThread(id: string): Promise<TapeMessage[] | null> {
  const response = await fetch(`/api/portal/conversations/${id}`, { cache: "no-store" });
  if (!response.ok) return null;
  const body = (await response.json()) as { data?: { messages?: TapeMessage[] } };
  return body.data?.messages ?? null;
}

async function markRead(id: string): Promise<void> {
  await fetch(`/api/portal/conversations/${id}/read`, {
    method: "POST",
    headers: { "x-csrf-token": csrf() },
  });
}

export function ThreadTape({ id, messages }: { id: string; messages: TapeMessage[] }) {
  const locale = useLocale();
  const [items, setItems] = useState(messages);
  const [problem, setProblem] = useState("");
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const count = items.length;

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
  }, [count]);

  useEffect(() => {
    const seen = new Set(
      messages.filter((message) => message.direction === "in").map((message) => message.id),
    );
    const ignore = false;
    let ticket = 0;

    const mark = () => {
      void markRead(id).catch(() => undefined);
    };

    const sync = () => {
      const mine = ++ticket;
      void loadThread(id)
        .then((next) => {
          if (ignore || mine !== ticket) return;
          if (next === null) {
            setProblem(screenCopy(locale, "action_failed"));
            return;
          }
          setProblem("");
          setItems(next);
          const fresh = next.some((message) => message.direction === "in" && !seen.has(message.id));
          for (const message of next) {
            if (message.direction === "in") seen.add(message.id);
          }
          if (fresh) mark();
        })
        .catch(() => {
          if (!ignore) setProblem(screenCopy(locale, "action_failed"));
        });
    };

    mark();
    sync();
    return watchLive(() => {
      if (!ignore) sync();
    });
  }, [id, locale, messages]);

  const waiting = items.some(pending);

  return (
    <div ref={scroller} className="thread-scroll min-h-0 flex-1 overflow-auto">
      <ol className="grid content-start gap-3 px-2 py-4" data-pending={waiting ? "true" : "false"}>
        {items.length === 0 ? (
          <li className="font-body text-sm text-ink/70">{screenCopy(locale, "no_thread")}</li>
        ) : null}
        {items.map((message, index) => {
          const mine = message.direction === "out";
          return (
            <li key={message.id} className={`flex flex-col ${mine ? "items-end" : "items-start"}`}>
              <div
                className={`max-w-[75%] px-4 py-2.5 font-body text-sm leading-6 ${mine ? "rounded-3xl rounded-br-md bg-ink text-paper" : "rounded-3xl rounded-bl-md bg-ink/10"}`}
              >
                {message.hasMedia ? <Picture id={message.id} lazy={index > 2} /> : null}
                {message.original.trim().length > 0 && message.original !== "Picture" ? (
                  <TranslationToggle
                    original={message.original}
                    translated={message.translated}
                    preferred={message.preferred}
                    unavailable={message.translationUnavailable}
                  />
                ) : null}
              </div>
              <p className="mt-1 font-mono text-xs text-ink/70">
                <time dateTime={message.sentAt ?? message.receivedAt ?? message.createdAt}>
                  {when(message)}
                </time>
                {message.holdReason ? ` · ${message.holdReason}` : ""}
                {message.blockReason ? ` · ${message.blockReason}` : ""}
              </p>
              {message.failureName === "TRANSLATION_TIMEOUT" ||
              message.failureName === "TRANSLATION_TOO_LONG" ? (
                <SendOriginal id={message.id} onError={setProblem} />
              ) : null}
              {pending(message) ? (
                <CancelButton id={message.id} returnTo={`/c/${id}`} onError={setProblem} />
              ) : null}
            </li>
          );
        })}
      </ol>
      {problem.length > 0 ? <p className="notice mx-2 mb-3 font-body text-sm">{problem}</p> : null}
    </div>
  );
}
