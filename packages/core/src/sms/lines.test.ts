import { describe, expect, it } from "vitest";
import { chooseSendingLine, lineRoom, type LineCandidate } from "./lines.js";

function line(
  position: number,
  sentToday: number,
  dailyCap: number,
  state: LineCandidate["state"],
): LineCandidate {
  return { position, sentToday, dailyCap, state };
}

describe("chooseSendingLine", () => {
  it("uses the first number while it is under its cap", () => {
    expect(chooseSendingLine([line(1, 49, 50, "ready"), line(2, 0, 100, "ready")])).toEqual({
      ok: true,
      position: 1,
    });
  });

  it("moves to the next number when the first cap is reached", () => {
    expect(
      chooseSendingLine([
        line(1, 50, 50, "ready"),
        line(2, 99, 100, "ready"),
        line(3, 0, 150, "ready"),
      ]),
    ).toEqual({ ok: true, position: 2 });
  });

  it("moves to the third number when the second cap is reached", () => {
    expect(
      chooseSendingLine([
        line(1, 50, 50, "ready"),
        line(2, 100, 100, "ready"),
        line(3, 0, 150, "ready"),
      ]),
    ).toEqual({ ok: true, position: 3 });
  });

  it("stops when every ready number has reached its cap", () => {
    expect(chooseSendingLine([line(1, 50, 50, "ready"), line(2, 100, 100, "ready")])).toEqual({
      ok: false,
      error: "limit_reached",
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

describe("lineRoom", () => {
  it("adds the remaining cap of each number until a blocked number", () => {
    expect(
      lineRoom([
        line(1, 40, 50, "ready"),
        line(2, 0, 100, "off"),
        line(3, 10, 100, "ready"),
        line(4, 0, 200, "blocked"),
      ]),
    ).toBe(100);
  });
});
