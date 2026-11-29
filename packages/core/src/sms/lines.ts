export type LineState = "ready" | "off" | "blocked";

export type LineCandidate = {
  position: number;
  sentToday: number;
  dailyCap: number;
  state: LineState;
};

export type LineChoice =
  { ok: true; position: number } | { ok: false; error: "line_unavailable" | "limit_reached" };

function ordered(lines: readonly LineCandidate[]): LineCandidate[] {
  return [...lines].sort((left, right) => left.position - right.position);
}

/**
 * Walk the user's numbers in order. A number that has reached its daily cap
 * yields to the next number. An off number is skipped. A paused or suspended
 * number stops the walk so a later number is not used in its place.
 */
export function chooseSendingLine(lines: readonly LineCandidate[]): LineChoice {
  for (const line of ordered(lines)) {
    if (line.state === "off") continue;
    if (line.state === "blocked") return { ok: false, error: "line_unavailable" };
    if (line.sentToday < line.dailyCap) return { ok: true, position: line.position };
  }
  const ready = ordered(lines).some((line) => line.state === "ready");
  return ready ? { ok: false, error: "limit_reached" } : { ok: false, error: "line_unavailable" };
}

export function lineRoom(lines: readonly LineCandidate[]): number {
  let room = 0;
  for (const line of ordered(lines)) {
    if (line.state === "off") continue;
    if (line.state === "blocked") break;
    room += Math.max(0, line.dailyCap - line.sentToday);
  }
  return room;
}
