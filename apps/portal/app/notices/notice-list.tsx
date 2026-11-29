"use client";

import { useState } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { csrf } from "@/lib/csrf";
import { useLocale } from "@/lib/locale";

export function NoticeList({
  notices,
}: {
  notices: { id: string; title: string; body: string; read: boolean }[];
}) {
  const locale = useLocale();
  const [rows, setRows] = useState(notices);

  async function mark(id: string) {
    const response = await fetch(`/api/portal/notices/${id}/read`, {
      method: "POST",
      headers: { "x-csrf-token": csrf() },
    });
    if (!response.ok) return;
    setRows((current) => current.map((row) => (row.id === id ? { ...row, read: true } : row)));
  }

  return (
    <ul className="tape mt-6">
      {rows.map((notice) => (
        <li key={notice.id}>
          <h2 className="font-display text-2xl">
            {notice.title}
            {notice.read ? null : (
              <>
                <span className="sr-only">{screenCopy(locale, "unread")}</span>
                <span className="ml-2 inline-block h-2 w-2 bg-signal" aria-hidden="true" />
              </>
            )}
          </h2>
          <p className="mt-2 font-body">{notice.body}</p>
          {notice.read ? null : (
            <button
              className="mt-3 border border-ink px-3 py-2"
              type="button"
              onClick={() => void mark(notice.id)}
            >
              {screenCopy(locale, "mark_read")}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}
