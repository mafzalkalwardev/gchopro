import { claimIphoneNext } from "@gchopro/db";
import { withIphone } from "@/lib/device";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request): Promise<Response> {
  return withIphone(request, (deviceId) => claimIphoneNext(deviceId));
}
