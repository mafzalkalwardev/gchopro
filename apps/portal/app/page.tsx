import { screenText } from "@/lib/copy";
import { requirePortal } from "@/lib/gate";
import { Composer } from "./composer";
import { Messages } from "./messages";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; filter?: string; tag?: string; send?: string; to?: string }>;
}) {
  await requirePortal();
  const query = await searchParams;
  return (
    <Messages
      query={query}
      pane={
        <>
          <h2 className="sr-only">{await screenText("new_message")}</h2>
          <Composer initialTo={query.to} />
        </>
      }
    />
  );
}
