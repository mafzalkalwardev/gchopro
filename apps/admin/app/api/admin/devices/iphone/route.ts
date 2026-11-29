import { apiData, iphoneGatewayRequest, loadEnv } from "@gchopro/core";
import { createIphoneGateway } from "@gchopro/db";
import { adminActor } from "@/lib/actor";
import { caught, guardCsrf, readJson } from "@/lib/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  try {
    const rejected = await guardCsrf(request, loadEnv().ADMIN_HOST);
    if (rejected) return rejected;
    const actor = await adminActor(request);
    const body = await readJson(request, iphoneGatewayRequest);
    return apiData(await createIphoneGateway(actor, body.name, body.email));
  } catch (error) {
    return caught(error);
  }
}
