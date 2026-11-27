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
      label: "Registered Neighborhood Houses",
      value: hasContract ? stats.totalHouses.toString() : "—",
      sub: hasContract ? "Verified solar prosumers & buyers" : "Connect contract to read live grid",
      icon: Home,
      accent: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    },
    {
      label: "Available Solar Surplus",
      value: hasContract ? `${stats.totalAvailableKwh.toString()} kWh` : "—",
      sub: hasContract
        ? `${stats.activeListingsCount.toString()} active neighborhood listings`
        : "Real-time surplus pool",
      icon: BatteryCharging,
      accent: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
    },
    {
      label: "Total P2P Energy Traded",
      value: hasContract ? `${stats.totalTradedKwh.toString()} kWh` : "—",
      sub: hasContract ? `${volumeAvax} AVAX settled on Fuji` : "Direct neighbor-to-neighbor flow",
      icon: Activity,
      accent: "text-sky-400 bg-sky-500/10 border-sky-500/20",
    },
    {
      label: "Transmission Loss Saved",
      value: "~14%",
      sub:
        hasContract && tradedKwhNum > 0
          ? `~${savedKwh} kWh spared vs. DISCO feeder lines`
          : "Local microgrid vs. long-distance DISCO grid",
      icon: ShieldCheck,
      accent: "text-violet-400 bg-violet-500/10 border-violet-500/20",
    },
  ];

  return (
    <section aria-label="Live On-Chain Neighborhood KPIs" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-4 shadow-sm transition hover:border-slate-700"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-slate-400">{card.label}</p>
                <p className="mt-1.5 text-2xl font-bold tracking-tight text-white">
                  {card.value}
                </p>
              </div>
              <div className={`rounded-xl border p-2.5 ${card.accent}`}>
                <Icon className="h-5 w-5" />
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">{card.sub}</p>
          </div>
        );
      })}
    </section>
  );
}
