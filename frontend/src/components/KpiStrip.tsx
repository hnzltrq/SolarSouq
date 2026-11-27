import { Activity, BatteryCharging, Home, ShieldCheck } from "lucide-react";
import { formatEther } from "viem";
import type { GridStats } from "../types/solarSouk";

interface KpiStripProps {
  stats: GridStats;
  hasContract: boolean;
}

export function KpiStrip({ stats, hasContract }: KpiStripProps) {
  const tradedKwhNum = Number(stats.totalTradedKwh);
  const savedKwh = (tradedKwhNum * 0.14).toFixed(1);
  const volumeAvax = Number(formatEther(stats.totalVolumeWei)).toFixed(4);

  const cards = [
    {
      label: "Registered Houses",
      value: hasContract ? stats.totalHouses.toString() : "—",
      sub: hasContract ? "Verified solar prosumers & buyers" : "Connect contract to read live grid",
      icon: Home,
      accent: "text-indigo-600 bg-indigo-50 border-indigo-100",
    },
    {
      label: "Available Solar Surplus",
      value: hasContract ? `${stats.totalAvailableKwh.toString()} kWh` : "—",
      sub: hasContract
        ? `${stats.activeListingsCount.toString()} active neighborhood listings`
        : "Real-time surplus pool",
      icon: BatteryCharging,
      accent: "text-emerald-600 bg-emerald-50 border-emerald-100",
    },
    {
      label: "Total P2P Energy Traded",
      value: hasContract ? `${stats.totalTradedKwh.toString()} kWh` : "—",
      sub: hasContract ? `${volumeAvax} AVAX settled on Fuji` : "Direct neighbor-to-neighbor flow",
      icon: Activity,
      accent: "text-sky-600 bg-sky-50 border-sky-100",
    },
    {
      label: "Transmission Loss Saved",
      value: "~14%",
      sub:
        hasContract && tradedKwhNum > 0
          ? `~${savedKwh} kWh spared vs. DISCO feeder lines`
          : "Local microgrid vs. long-distance DISCO grid",
      icon: ShieldCheck,
      accent: "text-amber-600 bg-amber-50 border-amber-100",
    },
  ];

  return (
    <section
      aria-label="Live On-Chain Neighborhood KPIs"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)] transition hover:border-indigo-200"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-500">{card.label}</p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900">
                  {card.value}
                </p>
              </div>
              <div className={`rounded-xl border p-2.5 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500">{card.sub}</p>
          </div>
        );
      })}
    </section>
  );
}
