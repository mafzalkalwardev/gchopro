export function initials(label: string): string {
  const trimmed = label.trim();
  const words = trimmed.split(/\s+/u).filter((part) => /[A-Za-z]/u.test(part));
  if (words.length >= 2) return `${words[0]?.[0] ?? ""}${words[1]?.[0] ?? ""}`.toUpperCase();
  const word = words[0];
  if (words.length === 1 && word !== undefined && word.length >= 2)
    return word.slice(0, 2).toUpperCase();
  const digits = trimmed.replace(/\D/gu, "");
  if (digits.length >= 2) return digits.slice(-2);
  const marks = Array.from(trimmed).filter((part) => part.trim().length > 0);
  if (marks.length >= 2) return `${marks[0] ?? ""}${marks[1] ?? ""}`;
  return marks[0] ?? "";
}
