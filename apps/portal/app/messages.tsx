import type { ReactNode } from "react";
import Link from "next/link";
import { cookies } from "next/headers";
import { COOKIE, SAFE_TEXT } from "@gchopro/core";
import { screenCopy } from "@gchopro/core/i18n";
import {
  listContactGroups,
  listConversations,
  listPortalNotices,
  portalProfile,
} from "@gchopro/db";
import { currentLocale } from "@/lib/copy";
import { PortalNav, requirePortal } from "@/lib/gate";
import { initials } from "@/lib/initials";
import { DeskMenu } from "./desk-menu";
import { InboxList } from "./inbox-list";
import { SessionWatch } from "./session-watch";

type Query = { q?: string; filter?: string; tag?: string; send?: string };

function sendNotice(code: string | undefined): string {
  if (code === undefined || !(code in SAFE_TEXT)) return "";
  return SAFE_TEXT[code as keyof typeof SAFE_TEXT];
}

function listHref(path: string, query: Query, filter?: string): string {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.tag) params.set("tag", query.tag);
  if (filter) params.set("filter", filter);
  const text = params.toString();
  return text.length > 0 ? `${path}?${text}` : path;
}

export async function Messages({
  pane,
  activeId,
  activeGroupId,
  query,
}: {
  pane: ReactNode;
  activeId?: string;
  activeGroupId?: string;
  query: Query;
}) {
  const session = await requirePortal();
  const token = (await cookies()).get(COOKIE.portal)?.value;
  const locale = await currentLocale();
  const text = (id: Parameters<typeof screenCopy>[1]) => screenCopy(locale, id);
  const [profile, notices, inbox, groups] = await Promise.all([
    portalProfile(token),
    listPortalNotices(session.userId),
    listConversations(token, query),
    listContactGroups(token),
  ]);
  const unread = notices.filter((notice) => notice.read !== true).length;
  const here = activeId ? `/c/${activeId}` : activeGroupId ? `/groups/${activeGroupId}` : "/";
  const reading = activeId !== undefined || activeGroupId !== undefined;
  const reminder =
    profile.subscription?.status === "active" &&
    profile.subscription.daysLeft > 0 &&
    profile.subscription.daysLeft <= 3;
  const inboxLabel = text("inbox");
  const searchLabel = text("search");
  function filterClass(active: boolean): string {
    return `inline-flex min-h-11 items-center border-b-2 px-1 ${active ? "border-ink text-ink" : "border-transparent text-ink/70"}`;
  }
  return (
    <main data-live="true" className="desk flex min-h-0 flex-col bg-paper text-ink">
      <PortalNav unread={unread} username={session.username} />
      <div className="flex shrink-0 items-center gap-3 px-4 lg:hidden">
        <DeskMenu />
        {reading ? (
          <Link href="/" className="inline-flex min-h-11 items-center font-body text-sm">
            {inboxLabel}
          </Link>
        ) : (
          <h1 className="font-display text-2xl leading-none">{inboxLabel}</h1>
        )}
      </div>
      {sendNotice(query.send).length > 0 ? (
        <p className="mx-4 mb-3 max-w-lg border border-signal px-4 py-3 font-body text-sm">
          {sendNotice(query.send)}
        </p>
      ) : null}
      {session.readOnly ? (
        <p className="mx-4 mb-4 max-w-lg border border-ink/20 px-4 py-3 font-body">
          {text("read_only")}
        </p>
      ) : null}
      {session.scheduled ? (
        <p className="mx-4 mb-4 max-w-lg border border-ink/20 px-4 py-3 font-body">
          {text("sending_starts")}
        </p>
      ) : null}
      {profile.line.health === "suspected_suspended" ? (
        <p className="mx-4 mb-4 max-w-lg border border-signal px-4 py-3 font-body">
          {text("line_down")}
        </p>
      ) : !profile.line.available ? (
        <p className="mx-4 mb-4 max-w-lg border border-signal px-4 py-3 font-body">
          {text("line_missing")}
        </p>
      ) : null}
      {reminder ? (
        <p className="mx-4 mb-4 max-w-lg border border-signal px-4 py-3 font-body">
          {text("subscription_ends").replace(
            "{days}",
            String(profile.subscription?.daysLeft ?? ""),
          )}
        </p>
      ) : null}
      <SessionWatch />
      <div className="messages mt-2">
        <section className={`messages-list px-3 py-4 lg:px-4 ${reading ? "max-lg:hidden" : ""}`}>
          <form className="inbox-find font-body text-sm" action={here}>
            <input
              className="min-h-11 min-w-0 rounded-full border border-ink/20 bg-paper px-4"
              name="q"
              aria-label={searchLabel}
              placeholder={searchLabel}
              defaultValue={query.q ?? ""}
            />
            {query.filter ? <input type="hidden" name="filter" value={query.filter} /> : null}
            <button className="sr-only" type="submit">
              {searchLabel}
            </button>
          </form>
          <Link
            href="/#compose"
            className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-ink px-4 font-body text-sm text-paper"
          >
            {text("send_new")}
            <span aria-hidden="true">+</span>
          </Link>
          <nav className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-body text-sm">
            <a className={filterClass(query.filter === undefined)} href={listHref(here, query)}>
              {text("open")}
            </a>
            <a
              className={filterClass(query.filter === "unread")}
              href={listHref(here, query, "unread")}
            >
              {text("unread")}
            </a>
            <a
              className={filterClass(query.filter === "failed")}
              href={listHref(here, query, "failed")}
            >
              {text("failed")}
            </a>
            <a
              className={filterClass(query.filter === "archived")}
              href={listHref(here, query, "archived")}
            >
              {text("archived")}
            </a>
          </nav>
          {groups.groups.length > 0 ? (
            <ul className="mt-3">
              {groups.groups.map((group) => (
                <li key={group.id}>
                  <Link
                    href={`/groups/${group.id}`}
                    aria-current={group.id === activeGroupId ? "page" : undefined}
                    className={`flex min-h-11 items-center gap-3 rounded-2xl px-2 py-2 ${group.id === activeGroupId ? "bg-ink/10" : ""}`}
                  >
                    <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-ink/10 font-body text-sm">
                      {initials(group.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-body">{group.name}</span>
                      <span className="block truncate font-body text-sm text-ink/70">
                        {group.contactIds.length === 1
                          ? text("one_person")
                          : text("people_count").replace(
                              "{count}",
                              String(group.contactIds.length),
                            )}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
          <ul className="mt-3">
            <InboxList
              initial={inbox.conversations}
              activeId={activeId}
              query={query}
              emptyLabel={text("no_conversations")}
            />
          </ul>
        </section>
        <section id={activeId ? undefined : "compose"} className="messages-pane px-3 pb-3">
          {pane}
        </section>
      </div>
    </main>
  );
}
