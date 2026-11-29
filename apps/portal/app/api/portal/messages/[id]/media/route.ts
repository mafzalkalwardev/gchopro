import { AppError, COOKIE, SAFE_TEXT } from "@gchopro/core";
import { readOwnedMedia } from "@gchopro/db";
import { caught, tokenFrom } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
): Promise<Response> {
  try {
    const params = await context.params;
    if (!/^[0-9a-f-]{36}$/iu.test(params.id)) {
      throw new AppError(400, "invalid_body", SAFE_TEXT.invalid_body);
    }
    const media = await readOwnedMedia(await tokenFrom(COOKIE.portal), params.id);
    if (media === null) throw new AppError(404, "not_found", SAFE_TEXT.not_found);
    const download = new URL(request.url).searchParams.get("download") === "1";
    return new Response(new Uint8Array(media.bytes), {
      headers: {
        "content-type": media.contentType,
        "cache-control": "private, max-age=3600",
        "content-disposition": `${download ? "attachment" : "inline"}; filename="picture.jpg"`,
      },
    });
  } catch (error) {
    return caught(error);
  }
}
