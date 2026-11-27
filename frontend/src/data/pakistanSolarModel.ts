export type InverterCapacityKw = 5 | 10 | 15;

export type ScenarioPresetId = "noon" | "monsoon" | "evening";

export interface ScenarioPreset {
  id: ScenarioPresetId;
  label: string;
  timeLabel: string;
  subtitle: string;
  hour: number;
  irradianceMultiplier: number;
  loadMultiplier: number;
}

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: "noon",
    label: "12:30 PM — Peak Sunny Noon",
    timeLabel: "12:30 PM",
    subtitle: "Clear Islamabad/Lahore midday sun, low residential base load, maximum surplus.",
    hour: 12.5,
    irradianceMultiplier: 1.0,
    loadMultiplier: 0.78,
  },
  {
    id: "monsoon",
    label: "03:30 PM — Monsoon Cloud Cover",
    timeLabel: "03:30 PM",
    subtitle: "Partial cloud shading across rooftops with moderate afternoon surplus.",
    hour: 15.5,
    irradianceMultiplier: 0.56,
    loadMultiplier: 0.96,
  },
  {
    id: "evening",
    label: "08:00 PM — Evening AC Peak",
    timeLabel: "08:00 PM",
    subtitle: "Zero rooftop solar generation + heavy split-AC load. Ideal time to buy P2P credits.",
    hour: 20.0,
    irradianceMultiplier: 0.0,
    loadMultiplier: 1.48,
  },
];

export const PAKISTAN_SECTORS = [
  "F-10 Markaz, Islamabad",
  "Bahria Town Phase 7, Rawalpindi",
  "DHA Phase 6, Lahore",
  "Gulberg III, Lahore",
  "Clifton Block 5, Karachi",
  "Hayatabad Phase 4, Peshawar",
];

export interface TelemetryPoint {
  hour: number;
  label: string;
  solarKw: number;
  loadKw: number;
}

export function formatHourLabel(hour: number): string {
  const wholeHours = Math.floor(hour);
  const mins = Math.round((hour - wholeHours) * 60);
  const period = wholeHours >= 12 ? "PM" : "AM";
  const displayHour = wholeHours % 12 === 0 ? 12 : wholeHours % 12;
  const paddedMins = mins.toString().padStart(2, "0");
  return `${displayHour}:${paddedMins} ${period}`;
}

/**
 * Compute instantaneous solar generation (kW) and household consumption (kW)
 * for a typical Pakistani urban residence at a given hour (0..23.5).
 */
export function computeTelemetryAtHour(
  hour: number,
  capacityKw: InverterCapacityKw,
  irradianceMultiplier: number,
  loadMultiplier: number
): { solarKw: number; loadKw: number } {
  // Solar window roughly 05:45 to 18:45 in Pakistan summer/spring
  let solarFactor = 0;
  if (hour >= 5.75 && hour <= 18.75) {
    const normalized = (hour - 5.75) / (18.75 - 5.75);
    solarFactor = Math.pow(Math.sin(Math.PI * normalized), 1.35);
  }

  // Real-world inverter thermal derating (~88% peak efficiency in Pakistani heat)
  const rawSolar = capacityKw * 0.88 * solarFactor * irradianceMultiplier;

  // Typical home consumption curve scaled mildly by house size
  const baseScale = capacityKw === 5 ? 0.7 : capacityKw === 10 ? 1.0 : 1.35;
  const morningPeak = 1.4 * Math.exp(-Math.pow((hour - 8.5) / 2.0, 2));
  const afternoonAc = 1.9 * Math.exp(-Math.pow((hour - 14.5) / 3.0, 2));
  const eveningAcPeak = 3.6 * Math.exp(-Math.pow((hour - 20.5) / 2.6, 2));
  const baseLoad = 0.85;

  const rawLoad = (baseLoad + morningPeak + afternoonAc + eveningAcPeak) * baseScale * loadMultiplier;

  return {
    solarKw: Number(rawSolar.toFixed(2)),
    loadKw: Number(rawLoad.toFixed(2)),
  };
}

export function generate24HourCurve(
  capacityKw: InverterCapacityKw,
  irradianceMultiplier: number,
  loadMultiplier: number
): TelemetryPoint[] {
  const points: TelemetryPoint[] = [];
  for (let h = 0; h <= 23.5; h += 0.5) {
    const { solarKw, loadKw } = computeTelemetryAtHour(
      h,
      capacityKw,
      irradianceMultiplier,
      loadMultiplier
    );
    points.push({
      hour: h,
      label: formatHourLabel(h),
      solarKw,
      loadKw,
    });
  }
  return points;
}
