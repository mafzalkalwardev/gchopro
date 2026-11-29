"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { initials } from "@/lib/initials";
import { watchLive } from "@/lib/live";
import { useLocale } from "@/lib/locale";

export type InboxRow = {
  id: string;
  peer: string;
  name?: string | null;
  preview: string;
  unread: number;
};

type Query = { q?: string; filter?: string; tag?: string };

export function InboxList({
  initial,
  activeId,
  query,
  emptyLabel,
}: {
  initial: InboxRow[];
  activeId?: string;
  query: Query;
  emptyLabel: string;
}) {
  const locale = useLocale();
  const [rows, setRows] = useState(initial);

  useEffect(() => {
    const params = new URLSearchParams();
    if (query.q) params.set("q", query.q);
    if (query.filter) params.set("filter", query.filter);
    if (query.tag) params.set("tag", query.tag);
    const load = () => {
      void fetch(`/api/portal/conversations?${params.toString()}`, { cache: "no-store" })
        .then((response) => (response.ok ? response.json() : null))
        .then((body: { data?: { conversations?: InboxRow[] } } | null) => {
          const next = body?.data?.conversations;
          if (next) setRows(next);
        })
        .catch(() => undefined);
    };
    return watchLive(load);
  }, [query.q, query.filter, query.tag]);

  if (rows.length === 0) {
    return <li className="px-2 py-6 font-body text-sm text-ink/70">{emptyLabel}</li>;
  }

  return rows.map((row) => {
    const unread = row.unread > 0 && row.id !== activeId;
    const saved = row.name?.trim() ?? "";
    const named = saved.length > 0;
    const title = named ? saved : row.peer;
    return (
      <li key={row.id}>
        <Link
          href={`/c/${row.id}`}
          aria-current={row.id === activeId ? "page" : undefined}
          className={`flex min-h-11 items-center gap-3 rounded-2xl px-2 py-2 ${row.id === activeId ? "bg-ink/10" : ""}`}
        >
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink/10 font-body text-sm">
            {initials(title)}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className={`block truncate ${named ? "font-body" : "font-mono"} ${unread ? "font-medium" : ""}`}
            >
              {title}
            </span>
            <span className="mt-0.5 block truncate font-body text-sm text-ink/70">
              {row.preview}
            </span>
          </span>
          {unread ? (
            <span className="sr-only">
              {screenCopy(locale, "unread_count").replace("{count}", String(row.unread))}
            </span>
          ) : null}
          {unread ? (
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-signal" aria-hidden="true" />
          ) : null}
        </Link>
      </li>
    );
  });
}
