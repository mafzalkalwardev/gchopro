import { cookies } from "next/headers";
import { screenText } from "@/lib/copy";
import { COOKIE, SAFE_TEXT } from "@gchopro/core";
import { listContacts, listPortalNotices } from "@gchopro/db";
import { PortalNav, requirePortal } from "@/lib/gate";
import { ContactDirectory } from "./contact-form";

export const dynamic = "force-dynamic";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ send?: string }>;
}) {
  const session = await requirePortal();
  const token = (await cookies()).get(COOKIE.portal)?.value;
  const [notices, rows] = await Promise.all([
    listPortalNotices(session.userId),
    listContacts(token),
  ]);
  const unread = notices.filter((notice) => notice.read !== true).length;
  const query = await searchParams;
  const send =
    query.send !== undefined && query.send in SAFE_TEXT
      ? SAFE_TEXT[query.send as keyof typeof SAFE_TEXT]
      : "";
  return (
    <main className="min-h-screen bg-paper px-6 py-10 text-ink">
      <PortalNav unread={unread} username={session.username} />

      <h1 className="mt-3 font-display text-4xl">{await screenText("contacts")}</h1>
      {send.length > 0 ? <p className="notice mt-4 font-body text-sm">{send}</p> : null}
      <ContactDirectory
        contacts={rows.contacts}
        searchLabel={await screenText("search")}
        createLabel={await screenText("create_contact")}
        editLabel={await screenText("edit_contact")}
      />
    </main>
  );
}
