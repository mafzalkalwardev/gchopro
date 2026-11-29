import { describe, expect, it } from "vitest";
import { IPHONE_WAKE_SUBJECT, IPHONE_WAKE_TEXT } from "./shortcut.js";

describe("iPhone wake mail", () => {
  it("uses a fixed subject and carries no message text", () => {
    expect(IPHONE_WAKE_SUBJECT).toBe("GCHOPRO-SEND");
    expect(IPHONE_WAKE_TEXT).toBe("A message is waiting.");
  });
});
