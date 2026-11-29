import { cookies } from "next/headers";
import { COOKIE } from "@gchopro/core";
import { listThread, withMediaFlags } from "@gchopro/db";
import { screenText } from "@/lib/copy";
import { requirePortal } from "@/lib/gate";
import { Messages } from "../../messages";
import { ThreadView } from "../../thread-view";

export const dynamic = "force-dynamic";

async function ThreadPane({
  readOnly,
  scheduled,
  threadPromise,
}: {
  readOnly: boolean;
  scheduled: boolean;
  threadPromise: Promise<Awaited<ReturnType<typeof listThread>>>;
}) {
  const thread = await threadPromise;
  const label = await screenText("thread");
  return (
    <>
      <span className="sr-only">{label}</span>
      <ThreadView
        id={thread.id}
        peer={thread.peer}
        contact={thread.contact}
        archived={thread.archived}
        optedOut={thread.optedOut}
        canSend={!readOnly && !scheduled && !thread.optedOut}
        messages={thread.messages}
      />
    </>
  );
}

export default async function ThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string; filter?: string; tag?: string; send?: string }>;
}) {
  const session = await requirePortal();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const token = (await cookies()).get(COOKIE.portal)?.value;
  const threadPromise = listThread(token, id).then((thread) => withMediaFlags(thread));
  return (
    <Messages
      query={query}
      activeId={id}
      pane={
        <ThreadPane
          readOnly={session.readOnly}
          scheduled={session.scheduled}
          threadPromise={threadPromise}
        />
      }
    />
  );
}
