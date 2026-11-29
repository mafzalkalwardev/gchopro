"use client";

import type { FormEvent } from "react";
import { grantSudo, saveSetting, testTranslation } from "./save";

export function TranslationForm({
  translation,
  onMessage,
}: {
  translation: {
    provider: "none" | "deepl" | "google" | "libretranslate";
    preview: boolean;
    deeplPlan: "free" | "pro";
    libreUrl: string;
    deeplConfigured: boolean;
    googleConfigured: boolean;
    libreConfigured: boolean;
  };
  onMessage: (message: string) => void;
}) {
  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const libre = String(form.get("libreUrl") ?? "").trim();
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
        await saveSetting("translation", {
          provider: String(form.get("provider") ?? "none"),
          deepl: { plan: String(form.get("deeplPlan") ?? "free") },
          google: {},
          libretranslate: { url: libre.length > 0 ? libre : null },
          preview_before_send: form.get("preview") === "on",
        }),
      );
    })();
  }

  return (
    <form className="grid gap-3" onSubmit={save}>
      <h2 className="font-display text-2xl">Translation</h2>
      <p className="font-body text-sm">
        Keys stay in the environment. DeepL {translation.deeplConfigured ? "is" : "is not"}{" "}
        configured. Google {translation.googleConfigured ? "is" : "is not"} configured.
        LibreTranslate {translation.libreConfigured ? "is" : "is not"} configured.
      </p>
      <label className="font-body text-sm">
        Provider
        <select
          className="mt-1 block w-full border border-ink/20 bg-paper px-3 py-2"
          name="provider"
          defaultValue={translation.provider}
        >
          <option value="none">None</option>
          <option value="deepl">DeepL</option>
          <option value="google">Google</option>
          <option value="libretranslate">LibreTranslate</option>
        </select>
      </label>
      <label className="font-body text-sm">
        DeepL plan
        <select
          className="mt-1 block w-full border border-ink/20 bg-paper px-3 py-2"
          name="deeplPlan"
          defaultValue={translation.deeplPlan}
        >
          <option value="free">Free</option>
          <option value="pro">Pro</option>
        </select>
      </label>
      <label className="font-body text-sm">
        LibreTranslate URL
        <input
          className="mt-1 block w-full border border-ink/20 bg-paper px-3 py-2"
          name="libreUrl"
          defaultValue={translation.libreUrl}
        />
      </label>
      <label className="font-body text-sm">
        <input name="preview" type="checkbox" defaultChecked={translation.preview} /> Preview before
        send
      </label>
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
      <div className="flex gap-3">
        <button className="w-fit bg-ink px-4 py-2 text-paper" type="submit">
          Save translation
        </button>
        <button
          className="w-fit border border-ink px-4 py-2"
          type="button"
          onClick={(event) => {
            const formElement = event.currentTarget.form;
            if (formElement === null) return;
            const form = new FormData(formElement);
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
                (await testTranslation()) ? "Provider test passed." : "Provider test failed.",
              );
            })();
          }}
        >
          Test provider
        </button>
      </div>
    </form>
  );
}
