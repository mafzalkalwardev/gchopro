import { iphoneReportBody } from "@gchopro/core";
import { reportIphone } from "@gchopro/db";
import { readDeviceJson, withIphone } from "@/lib/device";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request): Promise<Response> {
  return withIphone(request, async (deviceId) => {
    const body = await readDeviceJson(request, iphoneReportBody);
    return reportIphone(deviceId, body.id, body.result);
  });
}
