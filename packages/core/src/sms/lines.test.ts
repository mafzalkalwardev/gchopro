import { describe, expect, it } from "vitest";
import { chooseReplyLine, chooseSendingLine, lineRoom, type LineCandidate } from "./lines.js";

function line(
  position: number,
  sentToday: number,
  dailyCap: number,
  state: LineCandidate["state"],
): LineCandidate {
  return { position, sentToday, dailyCap, state };
}

describe("chooseSendingLine", () => {
  it("uses the first number while five replies are still held back", () => {
    expect(chooseSendingLine([line(1, 44, 50, "ready"), line(2, 0, 50, "ready")])).toEqual({
      ok: true,
      position: 1,
    });
  });

  it("moves a new chat to the next number once five replies remain", () => {
    expect(
      chooseSendingLine([
        line(1, 45, 50, "ready"),
        line(2, 44, 50, "ready"),
        line(3, 0, 50, "ready"),
      ]),
    ).toEqual({ ok: true, position: 2 });
  });

  it("moves to the third number when the second number is holding its replies", () => {
    expect(
      chooseSendingLine([
        line(1, 45, 50, "ready"),
        line(2, 45, 50, "ready"),
        line(3, 0, 50, "ready"),
      ]),
    ).toEqual({ ok: true, position: 3 });
  });

  it("stops new chats when every ready number is holding its replies", () => {
    expect(chooseSendingLine([line(1, 45, 50, "ready"), line(2, 45, 50, "ready")])).toEqual({
      ok: false,
      error: "limit_reached",
    });
  });

  it("keeps a small cap available for new chats", () => {
    expect(chooseSendingLine([line(1, 0, 1, "ready"), line(2, 0, 2, "ready")])).toEqual({
      ok: true,
      position: 1,
    });
  });

  it("does not pass a paused or suspended number", () => {
    expect(chooseSendingLine([line(1, 0, 50, "blocked"), line(2, 0, 100, "ready")])).toEqual({
      ok: false,
      error: "line_unavailable",
    });
    expect(chooseSendingLine([line(1, 50, 50, "ready"), line(2, 0, 100, "blocked")])).toEqual({
      ok: false,
      error: "line_unavailable",
    });
  });

  it("skips a number that is off", () => {
    expect(chooseSendingLine([line(1, 0, 50, "off"), line(2, 0, 100, "ready")])).toEqual({
      ok: true,
      position: 2,
    });
  });
});

describe("chooseReplyLine", () => {
  it("uses the same number after new chats have moved on", () => {
    expect(chooseReplyLine(line(1, 45, 50, "ready"))).toEqual({ ok: true, position: 1 });
  });

  it("stops when that number has used the replies as well", () => {
    expect(chooseReplyLine(line(1, 50, 50, "ready"))).toEqual({
      ok: false,
      error: "limit_reached",
    });
  });

  it("does not move a reply onto another number when this one is off", () => {
    expect(chooseReplyLine(line(1, 10, 50, "off"))).toEqual({
      ok: false,
      error: "line_unavailable",
    });
  });
});

describe("lineRoom", () => {
  it("adds the remaining new-chat room of each number until a blocked number", () => {
    expect(
      lineRoom([
        line(1, 40, 50, "ready"),
        line(2, 0, 100, "off"),
        line(3, 10, 100, "ready"),
        line(4, 0, 200, "blocked"),
      ]),
    ).toBe(90);
  });
});
