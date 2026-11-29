import { screenText } from "@/lib/copy";

export default async function PortalLoading() {
  return (
    <main className="grid min-h-dvh place-items-center bg-paper text-ink">
      <p className="font-body text-lg">{await screenText("loading")}</p>
    </main>
  );
}
