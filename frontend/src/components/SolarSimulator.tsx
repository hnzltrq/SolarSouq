import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowUpRight, CloudRain, Moon, Sun, Zap } from "lucide-react";
import {
  computeTelemetryAtHour,
  formatHourLabel,
  generate24HourCurve,
  SCENARIO_PRESETS,
  type InverterCapacityKw,
  type ScenarioPresetId,
} from "../data/pakistanSolarModel";

interface SolarSimulatorProps {
  onPrefillListing: (kwhAmount: number, priceAvax: string) => void;
  onJumpToMarketplace: () => void;
}

const CAPACITIES: InverterCapacityKw[] = [5, 10, 15];

export function SolarSimulator({
  onPrefillListing,
  onJumpToMarketplace,
}: SolarSimulatorProps) {
  const [capacityKw, setCapacityKw] = useState<InverterCapacityKw>(10);
  const [activePresetId, setActivePresetId] = useState<ScenarioPresetId>("noon");
  const [selectedHour, setSelectedHour] = useState<number>(12.5);

  const activePreset = useMemo(
    () => SCENARIO_PRESETS.find((p) => p.id === activePresetId) ?? SCENARIO_PRESETS[0],
    [activePresetId]
  );

  const curvePoints = useMemo(
    () =>
      generate24HourCurve(
        capacityKw,
        activePreset.irradianceMultiplier,
        activePreset.loadMultiplier
      ),
    [capacityKw, activePreset]
  );

  const currentTelemetry = useMemo(
    () =>
      computeTelemetryAtHour(
        selectedHour,
        capacityKw,
        activePreset.irradianceMultiplier,
        activePreset.loadMultiplier
      ),
    [selectedHour, capacityKw, activePreset]
  );

  const netKw = Number((currentTelemetry.solarKw - currentTelemetry.loadKw).toFixed(2));
  const isSurplus = netKw > 0.25;
  // Represent a 3-hour exportable microgrid trading block based on current net rate
  const exportableBlockKwh = isSurplus ? Math.max(1, Math.round(netKw * 3)) : 0;

  // SVG dimensions
  const width = 680;
  const height = 240;
  const padLeft = 40;
  const padRight = 16;
  const padTop = 16;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const maxY = useMemo(() => {
    const peak = curvePoints.reduce<number>(
      (acc, p) => Math.max(acc, p.solarKw, p.loadKw),
      capacityKw
    );
    return Math.max(6, Math.ceil(peak + 1));
  }, [curvePoints, capacityKw]);

  const toX = (hour: number) => padLeft + (hour / 23.5) * plotW;
  const toY = (kw: number) => padTop + plotH - (kw / maxY) * plotH;

  const solarPath = useMemo(() => {
    return curvePoints
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${toX(p.hour).toFixed(1)} ${toY(p.solarKw).toFixed(1)}`)
      .join(" ");
  }, [curvePoints, maxY]);

  const solarAreaPath = useMemo(() => {
    if (curvePoints.length === 0) return "";
    const firstX = toX(curvePoints[0].hour).toFixed(1);
    const lastX = toX(curvePoints[curvePoints.length - 1].hour).toFixed(1);
    const baseY = toY(0).toFixed(1);
    return `${solarPath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [solarPath, curvePoints, maxY]);

  const loadPath = useMemo(() => {
    return curvePoints
      .map((p, idx) => `${idx === 0 ? "M" : "L"} ${toX(p.hour).toFixed(1)} ${toY(p.loadKw).toFixed(1)}`)
      .join(" ");
  }, [curvePoints, maxY]);

  const markerX = toX(selectedHour);
  const markerSolarY = toY(currentTelemetry.solarKw);
  const markerLoadY = toY(currentTelemetry.loadKw);

  const handleSelectPreset = (presetId: ScenarioPresetId) => {
    const preset = SCENARIO_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActivePresetId(preset.id);
    setSelectedHour(preset.hour);
  };

  const presetIcon = (id: ScenarioPresetId) => {
    if (id === "noon") return <Sun className="h-3.5 w-3.5 text-amber-400" />;
    if (id === "monsoon") return <CloudRain className="h-3.5 w-3.5 text-sky-400" />;
    return <Moon className="h-3.5 w-3.5 text-indigo-300" />;
  };

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg">
      {/* Header Row */}
      <div className="flex flex-col gap-4 border-b border-slate-800 pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-md bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-300">
              <Zap className="h-3.5 w-3.5" />
              Pakistan Smart-Meter Telemetry Simulator
            </span>
            <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
              ~Rs. 24/kWh P2P vs. Rs. 58/kWh Grid Peak
            </span>
          </div>
          <h2 className="mt-2 text-lg font-bold text-white">
            24-Hour Rooftop Solar Generation vs. Household AC Load
          </h2>
          <p className="text-xs text-slate-400">{activePreset.subtitle}</p>
        </div>

        {/* Inverter Capacity Toggle */}
        <div className="flex flex-col items-start gap-1.5 sm:items-end">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Rooftop Inverter Size
          </span>
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950 p-1">
            {CAPACITIES.map((cap) => (
              <button
                key={cap}
                type="button"
                onClick={() => setCapacityKw(cap)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  capacityKw === cap
                    ? "bg-amber-500 text-slate-950 shadow"
                    : "text-slate-300 hover:text-white"
                }`}
              >
                {cap} kW
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Scenario Presets */}
      <div className="mt-4 flex flex-wrap gap-2">
        {SCENARIO_PRESETS.map((preset) => {
          const isSelected = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
                isSelected
                  ? "border-amber-500/60 bg-amber-500/15 text-amber-200"
                  : "border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-white"
              }`}
            >
              {presetIcon(preset.id)}
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Main Chart + Live Meter Readout */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* SVG Curve */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950/80 p-3 lg:col-span-8">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Solar Generation (kW)
              </span>
              <span className="inline-flex items-center gap-1.5 text-cyan-300">
                <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
                Home Load (kW)
              </span>
            </div>
            <span className="font-mono text-slate-300">
              Time: <strong className="text-white">{formatHourLabel(selectedHour)}</strong>
            </span>
          </div>

          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-56 w-full overflow-visible sm:h-64"
            role="img"
            aria-label="24-hour Pakistan solar generation and consumption curve"
          >
            <defs>
              <linearGradient id="solarAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f59e0b" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* Horizontal Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
              const val = Math.round(maxY * ratio);
              const y = toY(val);
              return (
                <g key={ratio}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="#1e293b"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px]"
                  >
                    {val}kW
                  </text>
                </g>
              );
            })}

            {/* X-axis Hour Labels */}
            {[0, 6, 12, 18, 23.5].map((h) => (
              <text
                key={h}
                x={toX(h)}
                y={height - 8}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {h === 23.5 ? "11:30 PM" : formatHourLabel(h)}
              </text>
            ))}

            {/* Solar Area + Line */}
            <path d={solarAreaPath} fill="url(#solarAreaGrad)" />
            <path d={solarPath} fill="none" stroke="#f59e0b" strokeWidth="2.5" />

            {/* Home Load Line */}
            <path
              d={loadPath}
              fill="none"
              stroke="#22d3ee"
              strokeWidth="2.2"
              strokeDasharray="5 3"
            />

            {/* Current Hour Vertical Marker */}
            <line
              x1={markerX}
              y1={padTop}
              x2={markerX}
              y2={height - padBottom}
              stroke="#94a3b8"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle cx={markerX} cy={markerSolarY} r="5" fill="#f59e0b" stroke="#0f172a" strokeWidth="2" />
            <circle cx={markerX} cy={markerLoadY} r="5" fill="#22d3ee" stroke="#0f172a" strokeWidth="2" />
          </svg>

          {/* Interactive Hour Slider */}
          <div className="mt-2 flex items-center gap-3 px-1">
            <label htmlFor="hour-slider" className="text-[11px] font-medium text-slate-400">
              Scrub Hour:
            </label>
            <input
              id="hour-slider"
              type="range"
              min={0}
              max={23.5}
              step={0.5}
              value={selectedHour}
              onChange={(e) => setSelectedHour(parseFloat(e.target.value))}
              className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-800 accent-amber-400"
            />
          </div>
        </div>

        {/* Live Telemetry Summary Card */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-slate-950/80 p-4 lg:col-span-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">Instant Smart-Meter Status</span>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isSurplus
                    ? "bg-emerald-500/15 text-emerald-300"
                    : "bg-rose-500/15 text-rose-300"
                }`}
              >
                {isSurplus ? (
                  <>
                    <ArrowUpRight className="h-3 w-3" /> Exporting Surplus
                  </>
                ) : (
                  <>
                    <ArrowDownRight className="h-3 w-3" /> Grid Deficit
                  </>
                )}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Solar Output</p>
                <p className="mt-0.5 text-lg font-bold text-amber-300">
                  {currentTelemetry.solarKw.toFixed(2)} kW
                </p>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
                <p className="text-[11px] text-slate-400">Home AC Load</p>
                <p className="mt-0.5 text-lg font-bold text-cyan-300">
                  {currentTelemetry.loadKw.toFixed(2)} kW
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900/70 p-3">
              <p className="text-[11px] text-slate-400">
                {isSurplus
                  ? "Simulated 3-Hr Surplus Block Ready to Sell"
                  : "Current Neighborhood Deficit"}
              </p>
              <p
                className={`mt-1 text-xl font-bold ${
                  isSurplus ? "text-emerald-400" : "text-rose-400"
                }`}
              >
                {isSurplus
                  ? `+${exportableBlockKwh} kWh (${netKw.toFixed(2)} kW net)`
                  : `${netKw.toFixed(2)} kW net draw`}
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                {isSurplus
                  ? "Export surplus directly to neighbors at 0.001 AVAX/kWh instead of low WAPDA buyback."
                  : "Rooftop generation is offline or below AC peak. Purchase clean credits from neighbors."}
              </p>
            </div>
          </div>

          <div className="mt-4">
            {isSurplus ? (
              <button
                type="button"
                onClick={() => onPrefillListing(exportableBlockKwh, "0.001")}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:brightness-110"
              >
                <Zap className="h-4 w-4" />
                List Surplus on Solar Souk ({exportableBlockKwh} kWh)
              </button>
            ) : (
              <button
                type="button"
                onClick={onJumpToMarketplace}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/15 px-4 py-2.5 text-xs font-bold text-cyan-200 transition hover:bg-cyan-500/25"
              >
                <ArrowDownRight className="h-4 w-4" />
                Browse Neighbor Solar Listings
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
