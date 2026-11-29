import Link from "next/link";
import { cookies } from "next/headers";
import { screenText } from "@/lib/copy";
import { COOKIE } from "@gchopro/core";
import { listContactGroups, listContacts, listPortalNotices } from "@gchopro/db";
import { PortalNav, requirePortal } from "@/lib/gate";
import { GroupEditor } from "./group-editor";

export const dynamic = "force-dynamic";

export default async function GroupsPage() {
  const session = await requirePortal();
  const token = (await cookies()).get(COOKIE.portal)?.value;
  const [notices, groups, contacts] = await Promise.all([
    listPortalNotices(session.userId),
    listContactGroups(token),
    listContacts(token),
  ]);
  const unread = notices.filter((notice) => notice.read !== true).length;
  const onePerson = await screenText("one_person");
  const peopleCount = await screenText("people_count");
  return (
    <main className="min-h-screen bg-paper px-6 py-10 text-ink">
      <PortalNav unread={unread} username={session.username} />

      <h1 className="mt-3 font-display text-4xl">{await screenText("groups")}</h1>
      <p className="mt-3 max-w-xl font-body text-sm text-ink/70">
        {await screenText("groups_intro")}
      </p>
      {groups.groups.length === 0 ? (
        <p className="mt-6 font-body text-sm">{await screenText("no_groups")}</p>
      ) : null}
      <ul className="mt-8 grid max-w-xl gap-2 font-body">
        {groups.groups.map((group) => (
          <li key={group.id}>
            <Link
              href={`/groups/${group.id}`}
              className="flex min-h-11 items-center justify-between rounded-2xl px-3 py-2 hover:bg-ink/10"
            >
              <span>{group.name}</span>
              <span className="text-sm text-ink/70">
                {group.contactIds.length === 1
                  ? onePerson
                  : peopleCount.replace("{count}", String(group.contactIds.length))}
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <GroupEditor
        contacts={contacts.contacts.map((contact) => ({ id: contact.id, name: contact.name }))}
      />
    </main>
  );
}
