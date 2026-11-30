export type LineState = "ready" | "off" | "blocked";

export type LineCandidate = {
  position: number;
  sentToday: number;
  dailyCap: number;
  state: LineState;
};

export type LineChoice =
  { ok: true; position: number } | { ok: false; error: "line_unavailable" | "limit_reached" };

/** Sends kept on a number so a chat that already used it can still be answered. */
export const REPLY_RESERVE = 5;

/** New chats stop this far below the daily cap. A cap of 5 or less has no separate reserve. */
export function freshCeiling(dailyCap: number, reserve = REPLY_RESERVE): number {
  if (dailyCap <= reserve) return dailyCap;
  return dailyCap - reserve;
}

function ordered(lines: readonly LineCandidate[]): LineCandidate[] {
  return [...lines].sort((left, right) => left.position - right.position);
}

/**
 * Walk the user's numbers in order for a new chat. A number that has only its
 * reply reserve left yields to the next number. An off number is skipped. A
 * paused or suspended number stops the walk so a later number is not used in
 * its place.
 */
export function chooseSendingLine(lines: readonly LineCandidate[]): LineChoice {
  for (const line of ordered(lines)) {
    if (line.state === "off") continue;
    if (line.state === "blocked") return { ok: false, error: "line_unavailable" };
    if (line.sentToday < freshCeiling(line.dailyCap)) return { ok: true, position: line.position };
  }
  const ready = ordered(lines).some((line) => line.state === "ready");
  return ready ? { ok: false, error: "limit_reached" } : { ok: false, error: "line_unavailable" };
}

/** A reply stays on this number while it is on and still under its full daily cap. */
export function chooseReplyLine(line: LineCandidate): LineChoice {
  if (line.state !== "ready") return { ok: false, error: "line_unavailable" };
  if (line.sentToday < line.dailyCap) return { ok: true, position: line.position };
  return { ok: false, error: "limit_reached" };
}

export function lineRoom(lines: readonly LineCandidate[]): number {
  let room = 0;
  for (const line of ordered(lines)) {
    if (line.state === "off") continue;
    if (line.state === "blocked") break;
    room += Math.max(0, freshCeiling(line.dailyCap) - line.sentToday);
  }
  return room;
}
