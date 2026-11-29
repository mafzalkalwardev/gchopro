"use client";

import type { FormEvent } from "react";
import { grantSudo, saveSetting, settingLines } from "./save";

export function AlertsForm({
  alerts,
  onMessage,
}: {
  alerts: { emailEnabled: boolean; emailTo: string; telegramEnabled: boolean; chatId: string };
  onMessage: (message: string) => void;
}) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void (async () => {
      const sudo = await grantSudo(
        String(form.get("password") ?? ""),
        String(form.get("code") ?? ""),
      );
      if (!sudo) {
        onMessage("Sudo was not granted.");
        return;
      }
      onMessage(
        await saveSetting("alerts", {
          email: {
            enabled: form.get("emailEnabled") === "on",
            to: settingLines(String(form.get("emailTo") ?? "")),
          },
          telegram: {
            enabled: form.get("telegramEnabled") === "on",
            chat_id: String(form.get("chatId") ?? "") || null,
          },
        }),
      );
    })();
  }

  return (
    <form className="grid gap-3" onSubmit={save}>
      <h2 className="font-display text-2xl">Alert channels</h2>
      <p className="font-body text-sm">
        The bot token stays in the environment. This section needs a recent sudo check.
      </p>
      <label className="font-body text-sm">
        <input name="emailEnabled" type="checkbox" defaultChecked={alerts.emailEnabled} /> Email
      </label>
      <input
        className="border border-ink/20 bg-paper px-3 py-2"
        name="emailTo"
        defaultValue={alerts.emailTo}
      />
      <label className="font-body text-sm">
        <input name="telegramEnabled" type="checkbox" defaultChecked={alerts.telegramEnabled} />{" "}
        Telegram
      </label>
      <input
        className="border border-ink/20 bg-paper px-3 py-2"
        name="chatId"
        defaultValue={alerts.chatId}
      />
      <input
        className="border border-ink/20 bg-paper px-3 py-2"
        name="password"
        type="password"
        placeholder="Your password"
        required
      />
      <input
        className="border border-ink/20 bg-paper px-3 py-2"
        name="code"
        placeholder="Authenticator code"
        inputMode="numeric"
        pattern="[0-9]{6}"
        required
      />
      <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
        Save alert channels
      </button>
    </form>
  );
}
