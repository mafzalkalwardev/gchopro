import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { AppError, COOKIE } from "@gchopro/core";
import { listGroupChat } from "@gchopro/db";
import { screenText } from "@/lib/copy";
import { requirePortal } from "@/lib/gate";
import { Messages } from "../../messages";
import { GroupThread } from "../../group-thread";

export const dynamic = "force-dynamic";

export default async function GroupChatPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; filter?: string; tag?: string; send?: string }>;
}) {
  const session = await requirePortal();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/iu.test(id)) notFound();
  const token = (await cookies()).get(COOKIE.portal)?.value;
  const labelPromise = screenText("groups");
  let chat;
  try {
    chat = await listGroupChat(token, id);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) notFound();
    throw error;
  }
  const label = await labelPromise;
  return (
    <Messages
      query={query}
      activeGroupId={chat.id}
      pane={
        <>
          <span className="sr-only">{label}</span>
          <GroupThread
            groupId={chat.id}
            name={chat.name}
            members={chat.members}
            canSend={!session.readOnly && !session.scheduled}
            messages={chat.messages}
          />
        </>
      }
    />
  );
}
