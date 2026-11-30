"use client";

import { csrf } from "@/lib/csrf";

import { useState, type FormEvent } from "react";
import { screenCopy } from "@gchopro/core/i18n";
import { useLocale } from "@/lib/locale";

type SimOption = { id: string; label: string };
type AssignedLine = { simId: string; dailyCap: number };

const CAPS = [50, 100, 150, 200];

export function UserActions({
  userId,
  status,
  subscriptionId,
  sims,
  lines,
}: {
  userId: string;
  status: string;
  subscriptionId: string | null;
  sims: SimOption[];
  lines: AssignedLine[];
}) {
  const locale = useLocale();
  const [message, setMessage] = useState("");
  const [password, setPassword] = useState("");

  async function send(path: string, body?: unknown) {
    const response = await fetch(path, {
      method: "POST",
      headers: { "content-type": "application/json", "x-csrf-token": csrf() },
      body: body === undefined ? "{}" : JSON.stringify(body),
    });
    const payload = (await response.json().catch(() => ({}))) as {
      message?: string;
      data?: { initialPassword?: string };
    };
    if (!response.ok) {
      setMessage(payload.message ?? "The action was not saved.");
      return;
    }
    if (payload.data?.initialPassword) setPassword(payload.data.initialPassword);
    setMessage("Saved.");
    if (payload.data?.initialPassword === undefined) window.location.reload();
  }

  function confirmSubmit(event: FormEvent<HTMLFormElement>, path: string, body?: unknown) {
    event.preventDefault();
    if (!window.confirm("Confirm this action?")) return;
    void send(path, body);
  }

  return (
    <div className="mt-8 grid max-w-lg gap-6">
      <form
        onSubmit={(event) => {
          const form = new FormData(event.currentTarget);
          const next = [0, 1, 2, 3].flatMap((index) => {
            const simId = String(form.get(`sim-${index}`) ?? "");
            if (simId.length === 0) return [];
            const dailyCap = Number(form.get(`cap-${index}`));
            const fallback = CAPS[index] ?? 50;
            return [
              {
                simId,
                dailyCap: Number.isInteger(dailyCap) && dailyCap >= 1 ? dailyCap : fallback,
              },
            ];
          });
          confirmSubmit(event, `/api/admin/users/${userId}/assign-sim`, { lines: next });
        }}
      >
        <p className="font-body text-sm">
          Assign up to four numbers in send order. A new chat uses the first number until 5 messages
          remain, then the next number. Those 5 stay available so a reply in that chat still goes
          out on the same number. Incoming texts on an earlier number still show up. An off number
          is skipped. A paused or suspended number stops sending.
        </p>
        {[0, 1, 2, 3].map((index) => (
          <div key={index} className="mt-3 grid gap-2">
            <label className="font-body text-sm" htmlFor={`assign-sim-${index}`}>
              Number {index + 1}
            </label>
            <select
              id={`assign-sim-${index}`}
              className="border border-ink bg-paper px-3 py-2"
              name={`sim-${index}`}
              defaultValue={lines[index]?.simId ?? ""}
            >
              <option value="">None</option>
              {sims.map((sim) => (
                <option key={sim.id} value={sim.id}>
                  {sim.label}
                </option>
              ))}
            </select>
            <label className="font-body text-sm" htmlFor={`assign-cap-${index}`}>
              Daily cap
            </label>
            <input
              id={`assign-cap-${index}`}
              className="border border-ink bg-paper px-3 py-2"
              name={`cap-${index}`}
              type="number"
              min={1}
              max={100000}
              defaultValue={lines[index]?.dailyCap ?? CAPS[index] ?? 50}
            />
          </div>
        ))}
        <button className="mt-2 border border-ink px-3 py-2" type="submit">
          Save numbers
        </button>
      </form>
      {subscriptionId ? (
        <div className="flex flex-wrap gap-2">
          <form
            onSubmit={(event) =>
              confirmSubmit(event, `/api/admin/subscriptions/${subscriptionId}/extend`, {
                planUnit: "month",
                planQuantity: 1,
              })
            }
          >
            <button className="border border-ink px-3 py-2" type="submit">
              Extend one month
            </button>
          </form>
          <form
            onSubmit={(event) =>
              confirmSubmit(event, `/api/admin/subscriptions/${subscriptionId}/pause`)
            }
          >
            <button className="border border-ink px-3 py-2" type="submit">
              Pause
            </button>
          </form>
          <form
            onSubmit={(event) =>
              confirmSubmit(event, `/api/admin/subscriptions/${subscriptionId}/resume`)
            }
          >
            <button className="border border-ink px-3 py-2" type="submit">
              Resume
            </button>
          </form>
          <form
            onSubmit={(event) =>
              confirmSubmit(event, `/api/admin/subscriptions/${subscriptionId}/disable`, {
                reason: "admin",
              })
            }
          >
            <button className="border border-ink px-3 py-2" type="submit">
              Disable subscription
            </button>
          </form>
          <form
            onSubmit={(event) =>
              confirmSubmit(event, `/api/admin/subscriptions/${subscriptionId}/enable`)
            }
          >
            <button className="border border-ink px-3 py-2" type="submit">
              Enable subscription
            </button>
          </form>
        </div>
      ) : null}
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          void (async () => {
            const sudo = await fetch("/api/admin/auth/sudo", {
              method: "POST",
              headers: { "content-type": "application/json", "x-csrf-token": csrf() },
              body: JSON.stringify({
                password: String(form.get("password") ?? ""),
                code: String(form.get("code") ?? ""),
              }),
            });
            if (!sudo.ok) {
              setMessage("Sudo was not granted.");
              return;
            }
            const intent = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
            if (intent === "delete") {
              if (!window.confirm("Delete this user's message data? The account stays.")) return;
              await send(`/api/admin/users/${userId}/delete-data`, {});
              return;
            }
            if (!window.confirm("Reset this password and sign the user out?")) return;
            await send(`/api/admin/users/${userId}/reset-password`, {});
          })();
        }}
      >
        <h2 className="font-display text-2xl">Reset password</h2>
        <label className="mt-2 grid gap-1 font-body text-sm">
          Your password
          <input
            className="border border-ink bg-paper px-3 py-2"
            name="password"
            type="password"
            required
          />
        </label>
        <label className="mt-2 grid gap-1 font-body text-sm">
          Authenticator code
          <input
            className="border border-ink bg-paper px-3 py-2"
            name="code"
            inputMode="numeric"
            required
          />
        </label>
        <div className="mt-2 flex flex-wrap gap-2">
          <button className="bg-ink px-3 py-2 font-body text-paper" type="submit" value="reset">
            Reset password
          </button>
          <button className="border border-ink px-3 py-2 font-body" type="submit" value="delete">
            {screenCopy(locale, "delete_data")}
          </button>
        </div>
      </form>
      {password.length > 0 ? (
        <p className="font-body text-sm">
          New password, shown once: <code className="font-mono">{password}</code>
        </p>
      ) : null}
      {status === "active" ? (
        <form
          onSubmit={(event) => {
            const form = new FormData(event.currentTarget);
            confirmSubmit(event, `/api/admin/users/${userId}/disable`, {
              reason: String(form.get("reason") ?? "disabled"),
            });
          }}
        >
          <label className="grid gap-1 font-body text-sm">
            Disable reason
            <input className="border border-ink bg-paper px-3 py-2" name="reason" required />
          </label>
          <button className="mt-2 border border-ink px-3 py-2" type="submit">
            Disable user
          </button>
        </form>
      ) : (
        <form onSubmit={(event) => confirmSubmit(event, `/api/admin/users/${userId}/enable`)}>
          <button className="border border-ink px-3 py-2" type="submit">
            Enable user
          </button>
        </form>
      )}
      <form
        onSubmit={(event) => confirmSubmit(event, `/api/admin/users/${userId}/revoke-sessions`)}
      >
        <button className="border border-ink px-3 py-2" type="submit">
          Revoke sessions
        </button>
      </form>
      {message.length > 0 ? <p className="font-body text-sm notice">{message}</p> : null}
    </div>
  );
}
