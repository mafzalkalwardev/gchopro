"use client";

import { csrf } from "@/lib/csrf";

import { FormEvent, useState, useSyncExternalStore } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { useLocale } from "@/lib/locale";
import { Mark } from "../mark";
import { ThemeSwitch } from "../preferences";

function useHydrated(): boolean {
  return useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
}

export default function LoginScreen({ title, notice }: { title: string; notice: string }) {
  const locale = useLocale();
  const [message, setMessage] = useState("");
  const hydrated = useHydrated();

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const response = await fetch("/api/portal/auth/login", {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: JSON.stringify({ username: form.get("username"), password: form.get("password") }),
    });
    const body = (await response.json()) as {
      message?: string;
      data?: { mustChangePassword: boolean };
    };
    if (!response.ok) {
      setMessage(body.message ?? screenCopy(locale, "action_failed"));
      return;
    }
    window.location.assign(body.data?.mustChangePassword ? "/password" : "/");
  }

  return (
    <main className="gate bg-paper text-ink">
      <section className="w-full max-w-sm border border-ink/15 px-5 py-8 sm:px-8">
        <p className="flex items-center gap-2 font-mono text-sm">
          <Mark />
          GChoPro
        </p>
        <h1 className="mt-2 font-display text-4xl">{title}</h1>
        <ThemeSwitch action="/api/portal/theme" next="/login" />
        {notice.length > 0 ? <p className="mt-4 font-body text-sm">{notice}</p> : null}
        <form
          className="mt-6 grid gap-3"
          method="post"
          action="/api/portal/auth/login"
          data-hydrated={hydrated ? "true" : "false"}
          onSubmit={onSubmit}
        >
          <label className="grid gap-1 font-body text-sm">
            {screenCopy(locale, "username")}
            <input
              className="w-full border border-ink bg-paper px-3"
              name="username"
              autoComplete="username"
              required
            />
          </label>
          <label className="grid gap-1 font-body text-sm">
            {screenCopy(locale, "password_label")}
            <input
              className="w-full border border-ink bg-paper px-3"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </label>
          <button className="mt-1 w-full bg-ink font-body text-paper" type="submit">
            {screenCopy(locale, "sign_in")}
          </button>
          {message.length > 0 ? <p className="font-body text-sm notice">{message}</p> : null}
        </form>
      </section>
    </main>
  );
}
