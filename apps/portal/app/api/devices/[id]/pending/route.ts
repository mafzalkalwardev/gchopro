import { callsForDevice, pendingMedia, pendingWork } from "@gchopro/db";
import { withDevice } from "@/lib/device";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  const { id } = await context.params;
  return withDevice(request, id, async (device) => {
    const work = await pendingWork(device.id);
    const media = await pendingMedia(work.messages);
    const calls = await callsForDevice(device.id);
    return {
      ...work,
      messages: work.messages.map((message) => {
        const picture = media.get(message.id);
        return picture === undefined
          ? message
          : { ...message, mediaType: "image/jpeg", media: picture };
      }),
      calls,
    };
  });
}
