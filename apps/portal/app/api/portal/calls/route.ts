import { z } from "zod";
import { COOKIE, apiData, loadEnv } from "@gchopro/core";
import { currentCall, hangupCall, requestCall } from "@gchopro/db";
import { caught, guardCsrf, readJson, tokenFrom } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const callBody = z.object({
  to: z.string().trim().min(1).max(32),
});

export async function GET(): Promise<Response> {
  try {
    return apiData(await currentCall(await tokenFrom(COOKIE.portal)));
  } catch (error) {
    return caught(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const denied = await guardCsrf(request, loadEnv().PORTAL_HOST);
    if (denied) return denied;
    const body = await readJson(request, callBody);
    return apiData(await requestCall(await tokenFrom(COOKIE.portal), body.to), 201);
  } catch (error) {
    return caught(error);
  }
}

export async function DELETE(request: Request): Promise<Response> {
  try {
    const denied = await guardCsrf(request, loadEnv().PORTAL_HOST);
    if (denied) return denied;
    const body = await readJson(request, z.object({ id: z.string().uuid() }));
    return apiData(await hangupCall(await tokenFrom(COOKIE.portal), body.id));
  } catch (error) {
    return caught(error);
  }
}
