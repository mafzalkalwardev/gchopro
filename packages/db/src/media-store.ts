import { AppError, SAFE_TEXT } from "@gchopro/core";
import { eq, sql } from "drizzle-orm";
import { uuidv7 } from "uuidv7";
import { getDb } from "./client.js";
import { normalizePhone, openSeal, readRegion, seal } from "./device-shared.js";
import { requireReady } from "./login.js";
import { sims, users } from "./schema.js";

function rowsOf(result: unknown): Record<string, unknown>[] {
  if (Array.isArray(result)) {
    return result.filter((row) => row !== null && typeof row === "object") as Record<
      string,
      unknown
    >[];
  }
  if (result !== null && typeof result === "object" && "rows" in result) {
    const rows = result.rows;
    if (!Array.isArray(rows)) return [];
    return rows.filter((row) => row !== null && typeof row === "object") as Record<
      string,
      unknown
    >[];
  }
  return [];
}

const IMAGE = "image/jpeg";

function reject(status: number, code: "not_found" | "invalid_body" | "line_unavailable"): never {
  const message =
    code === "not_found"
      ? SAFE_TEXT.not_found
      : code === "line_unavailable"
        ? SAFE_TEXT.line_unavailable
        : SAFE_TEXT.invalid_body;
  throw new AppError(status, code, message);
}

export async function saveMessageMedia(
  messageId: string,
  contentType: string,
  base64: string,
): Promise<void> {
  if (contentType !== IMAGE || base64.length === 0 || base64.length > 800_000) return;
  const sealed = seal(`message_media.data_enc.${messageId}`, base64);
  await getDb().execute(sql`
    insert into message_media (message_id, content_type, data_enc)
    values (${messageId}::uuid, ${contentType}, ${sealed})
    on conflict (message_id) do nothing
  `);
}

export async function mediaFlags(ids: string[]): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const result = await getDb().execute(sql`
    select message_id from message_media
    where message_id in (${sql.join(
      ids.map((id) => sql`${id}::uuid`),
      sql`, `,
    )})
  `);
  const found = new Set<string>();
  for (const row of rowsOf(result)) {
    if (typeof row.message_id === "string") found.add(row.message_id);
  }
  return found;
}

export async function withMediaFlags<T extends { messages: { id: string }[] }>(
  thread: T,
): Promise<T> {
  const flags = await mediaFlags(thread.messages.map((message) => message.id));
  return {
    ...thread,
    messages: thread.messages.map((message) => ({ ...message, hasMedia: flags.has(message.id) })),
  };
}

export async function readOwnedMedia(
  token: string | undefined,
  messageId: string,
): Promise<{ contentType: string; bytes: Buffer } | null> {
  const session = await requireReady(token, "portal");
  const result = await getDb().execute(sql`
    select messages.user_id, message_media.content_type, message_media.data_enc
    from message_media
    inner join messages on messages.id = message_media.message_id
    where message_media.message_id = ${messageId}::uuid
    limit 1
  `);
  const row = rowsOf(result)[0];
  if (row === undefined || row.user_id !== session.userId) return null;
  if (typeof row.data_enc !== "string" || typeof row.content_type !== "string") return null;
  const encoded = openSeal(`message_media.data_enc.${messageId}`, row.data_enc);
  if (encoded === null || encoded.length === 0) return null;
  return { contentType: row.content_type, bytes: Buffer.from(encoded, "base64") };
}

export async function pendingMedia(messages: { id: string }[]): Promise<Map<string, string>> {
  const flags = await mediaFlags(messages.map((message) => message.id));
  const found = new Map<string, string>();
  for (const message of messages) {
    if (!flags.has(message.id)) continue;
    const result = await getDb().execute(sql`
      select data_enc from message_media where message_id = ${message.id}::uuid limit 1
    `);
    const stored = rowsOf(result)[0]?.data_enc;
    const encoded = openSeal(
      `message_media.data_enc.${message.id}`,
      typeof stored === "string" ? stored : null,
    );
    if (encoded) found.set(message.id, encoded);
  }
  return found;
}

export async function requestCall(token: string | undefined, raw: string) {
  const session = await requireReady(token, "portal");
  const owned = await getDb()
    .select({ simId: users.simId })
    .from(users)
    .where(eq(users.id, session.userId))
    .limit(1);
  const simId = owned[0]?.simId;
  if (simId === null || simId === undefined) reject(422, "line_unavailable");
  const line = await getDb().select().from(sims).where(eq(sims.id, simId)).limit(1);
  const sim = line[0];
  if (sim === undefined) reject(422, "line_unavailable");
  let number: string;
  try {
    number = normalizePhone(raw, await readRegion(getDb()));
  } catch {
    reject(400, "invalid_body");
  }
  const id = uuidv7();
  const sealed = seal(`call_requests.number_enc.${id}`, number);
  await getDb().execute(sql`
    insert into call_requests (id, user_id, device_id, number_enc, status)
    values (${id}::uuid, ${session.userId}::uuid, ${sim.deviceId}::uuid, ${sealed}, 'queued')
  `);
  return { id, number };
}

export async function currentCall(token: string | undefined) {
  const session = await requireReady(token, "portal");
  const rows = rowsOf(
    await getDb().execute(sql`
      select id, number_enc, status from call_requests
      where user_id = ${session.userId}::uuid
      order by created_at desc
      limit 1
    `),
  );
  const row = rows[0];
  if (row === undefined || typeof row.id !== "string" || typeof row.number_enc !== "string") {
    return { call: null };
  }
  return {
    call: {
      id: row.id,
      number: openSeal(`call_requests.number_enc.${row.id}`, row.number_enc) ?? "",
      status: typeof row.status === "string" ? row.status : "",
    },
  };
}

export async function hangupCall(token: string | undefined, id: string) {
  const session = await requireReady(token, "portal");
  const updated = rowsOf(
    await getDb().execute(sql`
      update call_requests set status = 'hangup'
      where id = ${id}::uuid and user_id = ${session.userId}::uuid
        and status in ('queued', 'placed')
      returning id
    `),
  );
  if (updated.length === 0) reject(404, "not_found");
  return { id };
}

export async function callsForDevice(deviceId: string) {
  const rows = rowsOf(
    await getDb().execute(sql`
      select call_requests.id, call_requests.number_enc, call_requests.status,
             sims.subscription_id, sims.slot_index
      from call_requests
      inner join users on users.id = call_requests.user_id
      inner join sims on sims.id = users.sim_id
      where call_requests.device_id = ${deviceId}::uuid
        and call_requests.status in ('queued', 'hangup')
      order by call_requests.created_at asc
      limit 5
    `),
  );
  return rows.flatMap((row) => {
    if (typeof row.id !== "string" || typeof row.number_enc !== "string") return [];
    return [
      {
        id: row.id,
        number: openSeal(`call_requests.number_enc.${row.id}`, row.number_enc) ?? "",
        status: typeof row.status === "string" ? row.status : "",
        subscriptionId: Number(row.subscription_id),
        slotIndex: Number(row.slot_index),
      },
    ];
  });
}

export async function noteCall(
  deviceId: string,
  id: string,
  status: "placed" | "ended" | "failed",
) {
  await getDb().execute(sql`
    update call_requests set status = ${status}
    where id = ${id}::uuid and device_id = ${deviceId}::uuid
  `);
  return { ok: true };
}
