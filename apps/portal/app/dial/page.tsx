import { screenText } from "@/lib/copy";
import { listPortalNotices } from "@gchopro/db";
import { PortalNav, requirePortal } from "@/lib/gate";

export const dynamic = "force-dynamic";

export default async function DialPage() {
  const session = await requirePortal();
  const notices = await listPortalNotices(session.userId);
  const unread = notices.filter((notice) => notice.read !== true).length;
  return (
    <main className="flex min-h-dvh flex-col bg-paper text-ink">
      <PortalNav unread={unread} username={session.username} />
      <div className="grid flex-1 place-items-center px-6 py-10">
        <h1 className="text-center font-display text-5xl leading-tight sm:text-7xl lg:text-8xl">
          {await screenText("coming_soon")}
        </h1>
      </div>
    </main>
  );
}
