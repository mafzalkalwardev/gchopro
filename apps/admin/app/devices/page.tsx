import { listDevices } from "@gchopro/db";
import { screenText } from "@/lib/copy";
import { BenchNav, HealthMark, requireDesk } from "@/lib/desk";
import { IphoneForm } from "./iphone-form";
import { PairForm } from "./pair-form";

export const dynamic = "force-dynamic";

export default async function DevicesPage() {
  const session = await requireDesk();
  const devices = await listDevices();
  return (
    <main className="min-h-screen bg-paper text-ink">
      <BenchNav username={session.username} />
      <section className="px-6 py-8">
        <h1 className="font-display text-4xl">{await screenText("devices")}</h1>
        <table className="stack mt-6 w-full border-collapse font-body text-sm">
          <thead>
            <tr className="border-b border-ink/20 text-left font-mono text-xs uppercase">
              <th className="py-2">Name</th>
              <th>Status</th>
              <th>Online</th>
              <th>Battery</th>
              <th>Slots</th>
              <th>SIMs</th>
            </tr>
          </thead>
          <tbody>
            {devices.map((device) => (
              <tr key={device.id} className="border-b border-ink/10">
                <td className="py-3" data-label="Name">
                  <a href={`/devices/${device.id}`}>{device.name}</a>
                </td>
                <td data-label="Status">{device.status}</td>
                <td data-label="Online">{device.online ? "online" : "offline"}</td>
                <td data-label="Battery">{device.battery ?? "—"}</td>
                <td data-label="Slots">{device.slotsOnDevice}</td>
                <td data-label="SIMs">
                  {device.sims.map((sim) => (
                    <span key={sim.id} className="mr-3">
                      {sim.carrierName ?? "SIM"} <HealthMark health={sim.health} />
                    </span>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {devices.length === 0 ? <p className="mt-4 font-body">No handsets yet.</p> : null}
        <PairForm />
        <IphoneForm />
      </section>
    </main>
  );
}
