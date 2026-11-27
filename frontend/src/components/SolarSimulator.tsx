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
  const exportableBlockKwh = isSurplus ? Math.max(1, Math.round(netKw * 3)) : 0;

  // SVG dimensions tuned for clean right-column telemetry panel
  const width = 480;
  const height = 210;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 16;
  const padBottom = 28;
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
    if (id === "noon") return <Sun className="h-3.5 w-3.5 text-amber-500" />;
    if (id === "monsoon") return <CloudRain className="h-3.5 w-3.5 text-sky-500" />;
    return <Moon className="h-3.5 w-3.5 text-indigo-500" />;
  };

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
              <Zap className="h-3 w-3" />
              Pakistan Solar Simulator
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                isSurplus
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-rose-50 text-rose-700"
              }`}
            >
              {isSurplus ? (
                <>
                  <ArrowUpRight className="h-3 w-3" /> Surplus
                </>
              ) : (
                <>
                  <ArrowDownRight className="h-3 w-3" /> Deficit
                </>
              )}
            </span>
          </div>
          <h2 className="mt-2 text-base font-bold text-slate-900">
            Solar Generation &amp; Load Curve
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">{activePreset.subtitle}</p>
        </div>

        {/* Inverter Capacity Toggle */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          {CAPACITIES.map((cap) => (
            <button
              key={cap}
              type="button"
              onClick={() => setCapacityKw(cap)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                capacityKw === cap
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {cap} kW
            </button>
          ))}
        </div>
      </div>

      {/* Top Split Summary Metrics (Reference "Income" Card Style) */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#F8FAFC] p-3 ring-1 ring-slate-100">
          <p className="text-[11px] font-medium text-slate-500">Solar Output</p>
          <p className="mt-1 text-xl font-bold text-indigo-700">
            {currentTelemetry.solarKw.toFixed(2)} kW
          </p>
          <p className="mt-0.5 text-[11px] font-medium text-emerald-600">
            {isSurplus ? `+${exportableBlockKwh} kWh export block` : "Off-peak solar"}
          </p>
        </div>
        <div className="rounded-xl bg-[#F8FAFC] p-3 ring-1 ring-slate-100">
          <p className="text-[11px] font-medium text-slate-500">Home AC Load</p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            {currentTelemetry.loadKw.toFixed(2)} kW
          </p>
          <p
            className={`mt-0.5 text-[11px] font-medium ${
              isSurplus ? "text-slate-500" : "text-rose-600"
            }`}
          >
            {isSurplus ? `${netKw.toFixed(2)} kW net export` : `${netKw.toFixed(2)} kW net draw`}
          </p>
        </div>
      </div>

      {/* Indicative PKR Comparison Pill */}
      <div className="mt-3 flex items-center justify-between rounded-xl bg-emerald-50/80 px-3 py-2 text-[11px] font-medium text-emerald-800">
        <span>~Rs. 24/kWh P2P vs. Rs. 58/kWh Grid Peak</span>
        <span className="font-mono font-bold text-indigo-700">
          {formatHourLabel(selectedHour)}
        </span>
      </div>

      {/* Smooth SVG Line / Area Chart */}
      <div className="mt-4 rounded-xl border border-slate-100 bg-[#FAFBFD] p-3">
        <div className="mb-2 flex items-center justify-between text-[11px]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 font-medium text-indigo-700">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              Solar (kW)
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-amber-600">
              <span className="h-2 w-2 rounded-full bg-amber-500" />
              AC Load (kW)
            </span>
          </div>
          <span className="text-slate-400">24h Curve</span>
        </div>

        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-44 w-full overflow-visible sm:h-48"
          role="img"
          aria-label="24-hour Pakistan solar generation and consumption curve"
        >
          <defs>
            <linearGradient id="solarAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.24" />
              <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.01" />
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
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px]"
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
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-400 text-[10px]"
            >
              {h === 23.5 ? "11:30p" : formatHourLabel(h)}
            </text>
          ))}

          {/* Solar Area + Line */}
          <path d={solarAreaPath} fill="url(#solarAreaGrad)" />
          <path d={solarPath} fill="none" stroke="#4F46E5" strokeWidth="2.5" />

          {/* Home Load Line */}
          <path
            d={loadPath}
            fill="none"
            stroke="#F59E0B"
            strokeWidth="2"
            strokeDasharray="4 3"
          />

          {/* Current Hour Vertical Marker */}
          <line
            x1={markerX}
            y1={padTop}
            x2={markerX}
            y2={height - padBottom}
            stroke="#94A3B8"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
          <circle
            cx={markerX}
            cy={markerSolarY}
            r="5"
            fill="#4F46E5"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
          <circle
            cx={markerX}
            cy={markerLoadY}
            r="4.5"
            fill="#F59E0B"
            stroke="#FFFFFF"
            strokeWidth="2"
          />
        </svg>

        {/* Interactive Hour Slider */}
        <div className="mt-2 flex items-center gap-2.5">
          <label htmlFor="hour-slider" className="text-[11px] font-medium text-slate-500">
            Hour:
          </label>
          <input
            id="hour-slider"
            type="range"
            min={0}
            max={23.5}
            step={0.5}
            value={selectedHour}
            onChange={(e) => setSelectedHour(parseFloat(e.target.value))}
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-lg bg-slate-200 accent-indigo-600"
          />
        </div>
      </div>

      {/* Scenario Preset Selector Pills */}
      <div className="mt-3 flex flex-col gap-1.5">
        {SCENARIO_PRESETS.map((preset) => {
          const isSelected = preset.id === activePresetId;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset.id)}
              className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                isSelected
                  ? "border-indigo-200 bg-indigo-50/90 text-indigo-900"
                  : "border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <span className="inline-flex items-center gap-2">
                {presetIcon(preset.id)}
                {preset.label}
              </span>
              {isSelected && (
                <span className="h-2 w-2 rounded-full bg-indigo-600" />
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Action CTA */}
      <div className="mt-4">
        {isSurplus ? (
          <button
            type="button"
            onClick={() => onPrefillListing(exportableBlockKwh, "0.001")}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Zap className="h-4 w-4 text-amber-300" />
            List Surplus on Solar Souk ({exportableBlockKwh} kWh)
          </button>
        ) : (
          <button
            type="button"
            onClick={onJumpToMarketplace}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            <ArrowDownRight className="h-4 w-4" />
            Browse Neighbor Solar Listings
          </button>
        )}
      </div>
    </section>
  );
}
