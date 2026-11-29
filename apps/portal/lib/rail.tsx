"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

function Icon({ name }: { name: string }) {
  const shared = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.6,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  let body: ReactNode = (
    <>
      <path d="M4 13h4.2l1.6 2.4h4.4L15.8 13H20" />
      <path d="M5 13 7.2 6.5h9.6L19 13v5.2H5z" />
    </>
  );
  if (name === "contacts") {
    body = (
      <>
        <circle cx="12" cy="8" r="3" />
        <path d="M5.5 19.2c1.2-2.6 3.5-3.9 6.5-3.9s5.3 1.3 6.5 3.9" />
      </>
    );
  } else if (name === "groups") {
    body = (
      <>
        <circle cx="9" cy="9" r="2.4" />
        <circle cx="16" cy="9.5" r="2" />
        <path d="M4.8 18.2c.8-2.2 2.4-3.3 4.6-3.3 2.1 0 3.6 1 4.4 2.8" />
        <path d="M13.2 15.2c1.6-.2 3 .6 4 2.6" />
      </>
    );
  } else if (name === "dial") {
    body = (
      <>
        <path d="M8 4.5h2.2l1 2.4-1.4 1.1a9 9 0 0 0 4.2 4.2l1.1-1.4 2.4 1V14a1.5 1.5 0 0 1-1.6 1.5A12.5 12.5 0 0 1 6.5 6.1 1.5 1.5 0 0 1 8 4.5z" />
      </>
    );
  } else if (name === "settings") {
    body = (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 3.8v2.1M12 18.1v2.1M3.8 12h2.1M18.1 12h2.1M6.2 6.2l1.5 1.5M16.3 16.3l1.5 1.5M17.8 6.2l-1.5 1.5M7.7 16.3l-1.5 1.5" />
      </>
    );
  }
  return <svg {...shared}>{body}</svg>;
}

export function RailLinks({
  items,
  unread,
}: {
  items: { href: string; label: string; icon: string; match?: string[] }[];
  unread: number;
}) {
  const path = usePathname();
  return (
    <nav className="mt-6 grid content-start gap-1">
      {items.map((item) => {
        const matches = item.match ?? [item.href];
        const current =
          item.href === "/"
            ? path === "/" || path.startsWith("/c/")
            : matches.some((href) => path === href || path.startsWith(`${href}/`));
        return (
          <a
            key={item.href}
            href={item.href}
            aria-current={current ? "page" : undefined}
            onClick={() => {
              delete document.body.dataset.menu;
            }}
            className={`flex min-h-11 w-full items-center gap-3 rounded-full px-3 font-body text-sm ${current ? "bg-ink text-paper" : "text-ink"}`}
          >
            <Icon name={item.icon} />
            <span className="min-w-0 flex-1 truncate">{item.label}</span>
            {item.href === "/settings" && unread > 0 ? (
              <>
                <span className="sr-only">{unread}</span>
                <span className="h-2 w-2 shrink-0 rounded-full bg-signal" aria-hidden="true" />
              </>
            ) : null}
          </a>
        );
      })}
    </nav>
  );
}
