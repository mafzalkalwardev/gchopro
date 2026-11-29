import { screenText } from "@/lib/copy";

export default async function AdminLoading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper px-6 text-ink">
      <p className="font-body text-lg">{await screenText("loading")}</p>
    </main>
  );
}
