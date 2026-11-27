import { useEffect, useState, type FormEvent } from "react";
import {
  Award,
  CheckCircle2,
  Coins,
  ExternalLink,
  Home,
  Loader2,
  MapPin,
  PlusCircle,
  Sparkles,
  Wallet,
} from "lucide-react";
import { formatEther, parseEther, type Address } from "viem";
import { snowtraceTxUrl } from "../contracts/config";
import { PAKISTAN_SECTORS } from "../data/pakistanSolarModel";
import type { HouseProfile, TxFeedback } from "../types/solarSouk";

interface ProsumerPanelProps {
  account: Address | null;
  isCorrectChain: boolean;
  contractAddress: Address | null;
  house: HouseProfile | null;
  isLoadingHouse: boolean;
  prefillKwh: number | null;
  prefillPrice: string | null;
  prefillVersion: number;
  txFeedback: TxFeedback;
  onRegisterHouse: (name: string, sector: string, capacityKw: number) => Promise<void>;
  onCreateListing: (kwhAmount: bigint, pricePerKwhWei: bigint) => Promise<void>;
  onConnect: () => void;
  onSwitchToFuji: () => void;
}

export function ProsumerPanel({
  account,
  isCorrectChain,
  contractAddress,
  house,
  isLoadingHouse,
  prefillKwh,
  prefillPrice,
  prefillVersion,
  txFeedback,
  onRegisterHouse,
  onCreateListing,
  onConnect,
  onSwitchToFuji,
}: ProsumerPanelProps) {
  // Registration state
  const [houseName, setHouseName] = useState("");
  const [sector, setSector] = useState(PAKISTAN_SECTORS[0]);
  const [capacityKw, setCapacityKw] = useState("10");

  // Listing state
  const [kwhAmount, setKwhAmount] = useState("12");
  const [priceAvax, setPriceAvax] = useState("0.001");
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (prefillVersion > 0) {
      if (prefillKwh !== null && prefillKwh > 0) {
        setKwhAmount(String(prefillKwh));
      }
      if (prefillPrice) {
        setPriceAvax(prefillPrice);
      }
    }
  }, [prefillKwh, prefillPrice, prefillVersion]);

  const isBusy =
    txFeedback.stage === "confirming" || txFeedback.stage === "finalizing";
  const showInlineTx =
    txFeedback.stage !== "idle" &&
    (txFeedback.targetId === "register" || txFeedback.targetId === "list");

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const trimmedName = houseName.trim();
    const trimmedSector = sector.trim();
    const parsedCap = Number(capacityKw);

    if (!trimmedName || !trimmedSector) {
      setFormError("Enter both a house name and neighborhood sector.");
      return;
    }
    if (!Number.isInteger(parsedCap) || parsedCap <= 0) {
      setFormError("Inverter capacity must be a positive whole number (kW).");
      return;
    }
    await onRegisterHouse(trimmedName, trimmedSector, parsedCap);
  };

  const handleListingSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsedKwh = Number(kwhAmount);
    if (!Number.isInteger(parsedKwh) || parsedKwh <= 0) {
      setFormError("kWh amount must be a positive whole integer.");
      return;
    }

    let priceWei: bigint;
    try {
      priceWei = parseEther(priceAvax.trim());
    } catch {
      setFormError("Enter a valid AVAX price per kWh (e.g. 0.001).");
      return;
    }
    if (priceWei <= 0n) {
      setFormError("Price per kWh must be greater than 0 AVAX.");
      return;
    }

    await onCreateListing(BigInt(parsedKwh), priceWei);
  };

  const estimatedTotalAvax = (() => {
    try {
      const kwh = BigInt(Math.max(0, Math.floor(Number(kwhAmount) || 0)));
      const priceWei = parseEther(priceAvax.trim() || "0");
      return Number(formatEther(kwh * priceWei)).toFixed(4);
    } catch {
      return "0.0000";
    }
  })();

  return (
    <section
      id="prosumer-panel"
      className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            House Registration & Prosumer Control Panel
          </h2>
          <p className="text-xs text-slate-400">
            Register your Pakistani rooftop meter on Fuji to sell surplus kWh or track energy credits.
          </p>
        </div>
        {house?.isRegistered && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified Prosumer • {house.capacityKw.toString()} kW
          </span>
        )}
      </div>

      {!account ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 px-4 py-8 text-center">
          <Wallet className="h-8 w-8 text-amber-400" />
          <p className="mt-2 text-sm font-semibold text-white">
            Connect Core Wallet or MetaMask
          </p>
          <p className="mt-1 max-w-md text-xs text-slate-400">
            Connect your EVM wallet on Avalanche Fuji Testnet to register your house and trade solar kWh credits directly with neighbors.
          </p>
          <button
            type="button"
            onClick={onConnect}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-400"
          >
            <Wallet className="h-4 w-4" />
            Connect Wallet
          </button>
        </div>
      ) : !isCorrectChain ? (
        <div className="mt-5 flex flex-col items-center justify-center rounded-xl border border-rose-500/30 bg-rose-950/20 px-4 py-7 text-center">
          <p className="text-sm font-semibold text-rose-200">
            Wrong Network Detected
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Solar Souk operates exclusively on Avalanche Fuji Testnet (Chain ID 43113).
          </p>
          <button
            type="button"
            onClick={onSwitchToFuji}
            className="mt-3 rounded-xl bg-rose-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-400"
          >
            Switch to Avalanche Fuji
          </button>
        </div>
      ) : !contractAddress ? (
        <div className="mt-5 rounded-xl border border-amber-500/30 bg-amber-950/20 p-5 text-center">
          <p className="text-sm font-semibold text-amber-200">
            Contract Address Required for On-Chain Actions
          </p>
          <p className="mt-1 text-xs text-slate-300">
            Paste your deployed Fuji <code className="text-amber-300">SolarSouk</code> address in the top banner to enable house registration and solar listings.
          </p>
        </div>
      ) : isLoadingHouse ? (
        <div className="mt-6 flex items-center justify-center gap-2 py-8 text-xs text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
          Loading house profile from Avalanche Fuji...
        </div>
      ) : !house?.isRegistered ? (
        /* Unregistered Wallet Form */
        <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="house-name" className="block text-xs font-medium text-slate-300">
                House / Prosumer Name
              </label>
              <div className="relative mt-1.5">
                <Home className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="house-name"
                  type="text"
                  required
                  value={houseName}
                  onChange={(e) => setHouseName(e.target.value)}
                  placeholder="e.g. Khan Solar Villa"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="house-sector" className="block text-xs font-medium text-slate-300">
                Neighborhood / Sector
              </label>
              <div className="relative mt-1.5">
                <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="house-sector"
                  type="text"
                  required
                  value={sector}
                  onChange={(e) => setSector(e.target.value)}
                  placeholder="e.g. F-10 Markaz, Islamabad"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="house-capacity" className="block text-xs font-medium text-slate-300">
                Solar Inverter Capacity (kW)
              </label>
              <input
                id="house-capacity"
                type="number"
                min={1}
                step={1}
                required
                value={capacityKw}
                onChange={(e) => setCapacityKw(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Quick Sector Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] text-slate-400">Quick Sectors:</span>
            {PAKISTAN_SECTORS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSector(s)}
                className={`rounded-lg border px-2 py-1 text-[11px] transition ${
                  sector === s
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
                    : "border-slate-800 bg-slate-950 text-slate-400 hover:text-slate-200"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {formError && <p className="text-xs text-rose-400">{formError}</p>}

          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy && txFeedback.targetId === "register" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            Register House on Fuji
          </button>
        </form>
      ) : (
        /* Registered Prosumer Dashboard + Listing Form */
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Prosumer Stats */}
          <div className="space-y-3 lg:col-span-5">
            <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
              <p className="text-sm font-bold text-white">{house.name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                {house.sector}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <p className="text-[11px] text-slate-400">Credits Owned</p>
                <p className="mt-1 text-base font-bold text-cyan-300">
                  {house.energyCreditsKwh.toString()} kWh
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <p className="text-[11px] text-slate-400">Total Sold</p>
                <p className="mt-1 text-base font-bold text-emerald-300">
                  {house.totalSoldKwh.toString()} kWh
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3">
                <p className="text-[11px] text-slate-400">Total Earned</p>
                <p className="mt-1 flex items-center gap-1 text-base font-bold text-amber-300">
                  <Coins className="h-3.5 w-3.5 shrink-0" />
                  {Number(formatEther(house.totalEarnedWei)).toFixed(4)}
                </p>
              </div>
            </div>
          </div>

          {/* List Solar Surplus Form */}
          <form
            onSubmit={handleListingSubmit}
            className="rounded-xl border border-slate-800 bg-slate-950/80 p-4 lg:col-span-7"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">List Solar Surplus</h3>
              <span className="inline-flex items-center gap-1 text-[11px] text-emerald-300">
                <Award className="h-3.5 w-3.5" />
                Est. Total: {estimatedTotalAvax} AVAX
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="list-kwh" className="block text-xs font-medium text-slate-300">
                  kWh Amount to Sell
                </label>
                <input
                  id="list-kwh"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={kwhAmount}
                  onChange={(e) => setKwhAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="list-price" className="block text-xs font-medium text-slate-300">
                  Price per kWh (AVAX)
                </label>
                <input
                  id="list-price"
                  type="text"
                  inputMode="decimal"
                  required
                  value={priceAvax}
                  onChange={(e) => setPriceAvax(e.target.value)}
                  placeholder="0.001"
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            {formError && <p className="mt-2 text-xs text-rose-400">{formError}</p>}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-400">
                Default <code className="text-amber-300">0.001 AVAX/kWh</code> (~Rs. 24/kWh P2P vs. Rs. 58/kWh peak)
              </p>
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isBusy && txFeedback.targetId === "list" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <PlusCircle className="h-4 w-4" />
                )}
                Publish Listing on Fuji
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inline Transaction Status */}
      {showInlineTx && (
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            txFeedback.stage === "error"
              ? "border-rose-500/40 bg-rose-950/30 text-rose-200"
              : txFeedback.stage === "settled"
              ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
              : "border-amber-500/40 bg-amber-950/30 text-amber-200"
          }`}
        >
          <span className="font-medium">{txFeedback.message}</span>
          {txFeedback.txHash && (
            <a
              href={snowtraceTxUrl(txFeedback.txHash)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-mono underline hover:opacity-80"
            >
              Snowtrace Tx
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
    </section>
  );
}
