"use client";

import { csrf } from "@/lib/csrf";

import { useState, type FormEvent } from "react";

type Gateway = {
  deviceId: string;
  simId: string;
  token: string;
  email: string;
  nextUrl: string;
  reportUrl: string;
};

export function IphoneForm() {
  const [name, setName] = useState("iPhone");
  const [email, setEmail] = useState("");
  const [gateway, setGateway] = useState<Gateway | null>(null);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/admin/devices/iphone", {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: JSON.stringify({ name, email }),
    });
    const payload = (await response.json()) as { data?: Gateway; message?: string };
    if (!response.ok || payload.data === undefined) {
      setError(payload.message ?? "The iPhone gateway was not created.");
      return;
    }
    setGateway(payload.data);
  }

  return (
    <form onSubmit={submit} className="mt-8 max-w-md border border-ink/15 p-4">
      <h2 className="font-display text-2xl">iPhone eSIM</h2>
      <p className="mt-2 font-body text-sm">
        On the iPhone, turn off iMessage and RCS, and set this eSIM as the line used for messages.
        The token is shown once.
      </p>
      <label className="mt-4 block font-body text-sm" htmlFor="iphone-name">
        Name
      </label>
      <input
        id="iphone-name"
        className="mt-1 w-full border border-ink/20 bg-paper px-3 py-2"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <label className="mt-4 block font-body text-sm" htmlFor="iphone-email">
        Email
      </label>
      <input
        id="iphone-email"
        type="email"
        autoComplete="off"
        className="mt-1 w-full border border-ink/20 bg-paper px-3 py-2"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      <button className="mt-4 bg-ink px-4 py-2 font-body text-paper" type="submit">
        Create iPhone gateway
      </button>
      {error ? <p className="mt-3 notice">{error}</p> : null}
      {gateway ? (
        <div className="mt-4 break-all font-mono text-sm">
          <p>Authorization: Bearer {gateway.token}</p>
          <p className="mt-2">GET {gateway.nextUrl}</p>
          <p className="mt-2">POST {gateway.reportUrl}</p>
          <p className="mt-2">Wake mail subject GCHOPRO-SEND to {gateway.email}</p>
        </div>
      ) : null}
    </form>
  );
}
