import { csrf } from "@/lib/csrf";

export async function saveSetting(key: string, value: unknown): Promise<string> {
  const response = await fetch(`/api/admin/settings/${key}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", "x-csrf-token": csrf() },
    body: JSON.stringify({ value }),
  });
  const payload = (await response.json().catch(() => ({}))) as { message?: string };
  return response.ok ? "Saved." : (payload.message ?? "The setting was not saved.");
}

export function settingLines(value: string): string[] {
  return value
    .split(/[\n,]/u)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

export async function testTranslation(): Promise<boolean> {
  const response = await fetch("/api/admin/settings/translation/test", {
    method: "POST",
    headers: { "x-csrf-token": csrf() },
  });
  const payload = (await response.json().catch(() => ({}))) as { data?: { ok?: boolean } };
  return payload.data?.ok === true;
}

export async function grantSudo(password: string, code: string): Promise<boolean> {
  const response = await fetch("/api/admin/auth/sudo", {
    method: "POST",
    headers: { "content-type": "application/json", "x-csrf-token": csrf() },
    body: JSON.stringify({ password, code }),
  });
  return response.ok;
}
