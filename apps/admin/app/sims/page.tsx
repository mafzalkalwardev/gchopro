import { listSims } from "@gchopro/db";
import { screenText } from "@/lib/copy";
import { BenchNav, HealthMark, requireDesk } from "@/lib/desk";

export const dynamic = "force-dynamic";

export default async function SimsPage({
  searchParams,
}: {
  searchParams: Promise<{ health?: string; deviceId?: string; assigned?: string }>;
}) {
  const session = await requireDesk();
  const query = await searchParams;
  const sims = await listSims({
    health: query.health,
    deviceId: query.deviceId,
    assigned: query.assigned === "true" ? true : query.assigned === "false" ? false : undefined,
  });
  return (
    <main className="min-h-screen bg-paper text-ink">
      <BenchNav username={session.username} />
      <section className="px-6 py-8">
        <h1 className="font-display text-4xl">{await screenText("sims")}</h1>
        <form className="mt-4 flex flex-wrap gap-3 font-body text-sm" method="get">
          <input
            className="border border-ink/20 bg-paper px-3 py-2"
            name="health"
            aria-label={await screenText("status")}
            placeholder={await screenText("status")}
            defaultValue={query.health ?? ""}
          />
          <input
            className="border border-ink/20 bg-paper px-3 py-2"
            name="deviceId"
            aria-label={await screenText("device")}
            placeholder={await screenText("device")}
            defaultValue={query.deviceId ?? ""}
          />
          <button className="border border-ink px-4 py-2" type="submit">
            Filter
          </button>
        </form>
        <table className="stack mt-6 w-full font-body text-sm">
          <thead>
            <tr className="border-b border-ink/20 text-left font-mono text-xs uppercase">
              <th className="py-2">Line</th>
              <th>Device</th>
              <th>Health</th>
              <th>User</th>
              <th>Today</th>
            </tr>
          </thead>
          <tbody>
            {sims.map((sim) => (
              <tr key={sim.id} className="border-b border-ink/10">
                <td className="py-3" data-label="Line">
                  <a href={`/sims/${sim.id}`}>{sim.phoneNumber ?? sim.carrierName ?? "SIM"}</a>
                </td>
                <td data-label="Device">{sim.deviceName}</td>
                <td data-label="Health">
                  <HealthMark health={sim.health} />
                </td>
                <td data-label="User">{sim.assignedUser?.username ?? "Unassigned"}</td>
                <td data-label="Today">
                  {sim.usageToday.sent} / {sim.usageToday.segments}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
