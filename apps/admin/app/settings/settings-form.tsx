"use client";

import { FormEvent, useState } from "react";
import { saveSetting, settingLines } from "./save";
import { AlertsForm } from "./alerts-form";
import { TranslationForm } from "./translation-form";

export function SettingsForms(props: {
  health: {
    consecutive_failure_threshold: number;
    suspension_signal_threshold: number;
    offline_after_seconds: number;
    battery_low_percent: number;
  };
  optOutKeywords: string;
  optInKeywords: string;
  confirmation: { enabled: boolean; text_en: string; text_zh: string };
  signature: { enabled: boolean; text: string };
  content: { blocked_keywords: string; block_urls: boolean };
  testNumbers: string;
  alerts: { emailEnabled: boolean; emailTo: string; telegramEnabled: boolean; chatId: string };
  translation: {
    provider: "none" | "deepl" | "google" | "libretranslate";
    preview: boolean;
    deeplPlan: "free" | "pro";
    libreUrl: string;
    deeplConfigured: boolean;
    googleConfigured: boolean;
    libreConfigured: boolean;
  };
}) {
  const [message, setMessage] = useState("");

  function onHealth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void saveSetting("health", {
      consecutive_failure_threshold: Number(form.get("failures")),
      suspension_signal_threshold: Number(form.get("signals")),
      offline_after_seconds: Number(form.get("offline")),
      battery_low_percent: Number(form.get("battery")),
    }).then(setMessage);
  }

  return (
    <div className="mt-8 grid max-w-xl gap-10">
      <TranslationForm translation={props.translation} onMessage={setMessage} />
      <form className="grid gap-3" onSubmit={onHealth}>
        <h2 className="font-display text-2xl">Health</h2>
        <label className="font-body text-sm">
          Consecutive failures
          <input
            className="mt-1 block w-full border border-ink/20 bg-paper px-3 py-2"
            name="failures"
            type="number"
            min={1}
            defaultValue={props.health.consecutive_failure_threshold}
          />
        </label>
        <label className="font-body text-sm">
          Suspension signals in 24 hours
          <input
            className="mt-1 block w-full border border-ink/20 bg-paper px-3 py-2"
            name="signals"
            type="number"
            min={1}
            defaultValue={props.health.suspension_signal_threshold}
          />
        </label>
        <label className="font-body text-sm">
          Offline after seconds
          <input
            className="mt-1 block w-full border border-ink/20 bg-paper px-3 py-2"
            name="offline"
            type="number"
            min={1}
            defaultValue={props.health.offline_after_seconds}
          />
        </label>
        <label className="font-body text-sm">
          Low battery percent
          <input
            className="mt-1 block w-full border border-ink/20 bg-paper px-3 py-2"
            name="battery"
            type="number"
            min={1}
            max={100}
            defaultValue={props.health.battery_low_percent}
          />
        </label>
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save health
        </button>
      </form>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void saveSetting(
            "opt_out_keywords",
            settingLines(String(form.get("keywords") ?? "")),
          ).then(setMessage);
        }}
      >
        <h2 className="font-display text-2xl">Opt-out keywords</h2>
        <textarea
          className="min-h-24 border border-ink/20 bg-paper px-3 py-2"
          name="keywords"
          defaultValue={props.optOutKeywords}
        />
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save keywords
        </button>
      </form>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void saveSetting(
            "opt_in_keywords",
            settingLines(String(form.get("keywords") ?? "")),
          ).then(setMessage);
        }}
      >
        <h2 className="font-display text-2xl">Opt-in keywords</h2>
        <textarea
          className="min-h-20 border border-ink/20 bg-paper px-3 py-2"
          name="keywords"
          defaultValue={props.optInKeywords}
        />
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save opt-in
        </button>
      </form>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void saveSetting("opt_out_confirmation", {
            enabled: form.get("enabled") === "on",
            text_en: String(form.get("text_en") ?? ""),
            text_zh: String(form.get("text_zh") ?? ""),
          }).then(setMessage);
        }}
      >
        <h2 className="font-display text-2xl">Opt-out confirmation</h2>
        <label className="font-body text-sm">
          <input name="enabled" type="checkbox" defaultChecked={props.confirmation.enabled} /> Send
          one confirmation
        </label>
        <textarea
          className="min-h-20 border border-ink/20 bg-paper px-3 py-2"
          name="text_en"
          defaultValue={props.confirmation.text_en}
        />
        <textarea
          className="min-h-20 border border-ink/20 bg-paper px-3 py-2"
          name="text_zh"
          defaultValue={props.confirmation.text_zh}
        />
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save confirmation
        </button>
      </form>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void saveSetting("sender_signature", {
            enabled: form.get("enabled") === "on",
            text: String(form.get("text") ?? ""),
          }).then(setMessage);
        }}
      >
        <h2 className="font-display text-2xl">Sender signature</h2>
        <label className="font-body text-sm">
          <input name="enabled" type="checkbox" defaultChecked={props.signature.enabled} /> Append
          the signature
        </label>
        <input
          className="border border-ink/20 bg-paper px-3 py-2"
          name="text"
          defaultValue={props.signature.text}
        />
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save signature
        </button>
      </form>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void saveSetting("content_rules", {
            blocked_keywords: settingLines(String(form.get("keywords") ?? "")),
            block_urls: form.get("urls") === "on",
          }).then(setMessage);
        }}
      >
        <h2 className="font-display text-2xl">Content rules</h2>
        <textarea
          className="min-h-20 border border-ink/20 bg-paper px-3 py-2"
          name="keywords"
          defaultValue={props.content.blocked_keywords}
        />
        <label className="font-body text-sm">
          <input name="urls" type="checkbox" defaultChecked={props.content.block_urls} /> Block URLs
        </label>
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save content rules
        </button>
      </form>
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void saveSetting("test_numbers", settingLines(String(form.get("numbers") ?? ""))).then(
            setMessage,
          );
        }}
      >
        <h2 className="font-display text-2xl">Re-test numbers</h2>
        <textarea
          className="min-h-20 border border-ink/20 bg-paper px-3 py-2"
          name="numbers"
          defaultValue={props.testNumbers}
        />
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save test numbers
        </button>
      </form>
      <AlertsForm alerts={props.alerts} onMessage={setMessage} />
      {message ? <p className="font-body text-sm">{message}</p> : null}
    </div>
  );
}
