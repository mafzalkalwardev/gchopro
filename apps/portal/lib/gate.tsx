import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE } from "@gchopro/core";
import { isSessionRecord, readSession, sessionStep, type SessionRecord } from "@gchopro/db";
import { DeskMenu } from "@/app/desk-menu";
import { Mark } from "@/app/mark";
import { SignOut } from "@/app/sign-out";
import { screenText } from "@/lib/copy";
import { RailLinks } from "@/lib/rail";

export async function requirePortal(): Promise<SessionRecord> {
  const token = (await cookies()).get(COOKIE.portal)?.value;
  const session = await readSession(token);
  if (!isSessionRecord(session)) redirect("/login");
  const step = sessionStep(session);
  if (step === "password") redirect("/password");
  if (step === "aup") redirect("/aup");
  if (session.blocked) redirect("/inactive");
  return session;
}

export async function PortalNav({ unread, username }: { unread: number; username: string }) {
  const items = [
    { href: "/", label: await screenText("nav_inbox"), icon: "inbox" },
    { href: "/contacts", label: await screenText("nav_contacts"), icon: "contacts" },
    { href: "/groups", label: await screenText("nav_groups"), icon: "groups" },
    { href: "/dial", label: await screenText("dial"), icon: "dial" },
    {
      href: "/settings",
      label: await screenText("nav_settings"),
      icon: "settings",
      match: ["/settings", "/templates", "/scheduled", "/usage", "/notices"],
    },
  ];
  return (
    <>
      <div className="portal-bar sticky top-0 z-20 flex items-center gap-3 bg-paper px-4 py-2 lg:hidden">
        <DeskMenu />
        <span className="font-body text-sm">GChoPro</span>
      </div>
      <aside className="rail px-3 py-5">
        <p className="flex items-center gap-2 px-2 font-body text-sm">
          <Mark />
          GChoPro
        </p>
        <RailLinks items={items} unread={unread} />
        <div className="rail-account">
          <p data-testid="signed-in" className="px-3 font-body text-sm">
            {username}
          </p>
          <SignOut />
        </div>
      </aside>
    </>
  );
}
