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
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            My House &amp; Prosumer Meter
          </h2>
          <p className="text-xs text-slate-500">
            Register your Pakistani rooftop meter on Fuji or publish surplus kWh.
          </p>
        </div>
        {house?.isRegistered && (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Verified • {house.capacityKw.toString()} kW
          </span>
        )}
      </div>

      {!account ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#F8FAFC] px-4 py-6 text-center">
          <div className="rounded-full bg-indigo-50 p-3 text-indigo-600">
            <Wallet className="h-6 w-6" />
          </div>
          <p className="mt-2.5 text-sm font-bold text-slate-900">
            Connect Core Wallet or MetaMask
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Connect on Avalanche Fuji Testnet to register your house and sell surplus energy.
          </p>
          <button
            type="button"
            onClick={onConnect}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Wallet className="h-4 w-4" />
            Connect Wallet
          </button>
        </div>
      ) : !isCorrectChain ? (
        <div className="mt-4 flex flex-col items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-6 text-center">
          <p className="text-sm font-bold text-rose-800">Wrong Network Detected</p>
          <p className="mt-1 text-xs text-rose-600">
            Solar Souk operates exclusively on Avalanche Fuji Testnet (Chain ID 43113).
          </p>
          <button
            type="button"
            onClick={onSwitchToFuji}
            className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-700"
          >
            Switch to Avalanche Fuji
          </button>
        </div>
      ) : !contractAddress ? (
        <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
          <p className="text-sm font-bold text-amber-900">
            Contract Address Required
          </p>
          <p className="mt-1 text-xs text-amber-700">
            Paste your deployed Fuji <code className="font-mono font-semibold">SolarSouk</code> address in the top banner to enable registration and listings.
          </p>
        </div>
      ) : isLoadingHouse ? (
        <div className="mt-6 flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
          Loading house profile from Avalanche Fuji...
        </div>
      ) : !house?.isRegistered ? (
        /* Unregistered Wallet Form */
        <form onSubmit={handleRegisterSubmit} className="mt-4 space-y-3.5">
          <div>
            <label htmlFor="house-name" className="block text-xs font-semibold text-slate-700">
              House / Prosumer Name
            </label>
            <div className="relative mt-1">
              <Home className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="house-name"
                type="text"
                required
                value={houseName}
                onChange={(e) => setHouseName(e.target.value)}
                placeholder="e.g. Khan Solar Villa"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="house-sector" className="block text-xs font-semibold text-slate-700">
              Neighborhood / Sector
            </label>
            <div className="relative mt-1">
              <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="house-sector"
                type="text"
                required
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                placeholder="e.g. F-10 Markaz, Islamabad"
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="house-capacity" className="block text-xs font-semibold text-slate-700">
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
              className="mt-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>

          {/* Quick Sector Chips */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-400">Quick Sectors:</span>
            {PAKISTAN_SECTORS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSector(s)}
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                  sector === s
                    ? "border-indigo-200 bg-indigo-50 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800"
                }`}
              >
                {s}
              </button>
            ))}
          </div>

          {formError && <p className="text-xs font-medium text-rose-600">{formError}</p>}

          <button
            type="submit"
            disabled={isBusy}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isBusy && txFeedback.targetId === "register" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-amber-300" />
            )}
            Register House on Fuji
          </button>
        </form>
      ) : (
        /* Registered Prosumer Stats + Listing Form */
        <div className="mt-4 space-y-4">
          {/* Prosumer Profile Strip */}
          <div className="rounded-xl bg-[#F8FAFC] p-3.5 ring-1 ring-slate-100">
            <p className="text-sm font-bold text-slate-900">{house.name}</p>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-indigo-500" />
              {house.sector}
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-xl bg-[#F8FAFC] p-2.5 ring-1 ring-slate-100">
              <p className="text-[10px] font-medium text-slate-500">Credits Owned</p>
              <p className="mt-1 text-sm font-bold text-indigo-700">
                {house.energyCreditsKwh.toString()} kWh
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2.5 ring-1 ring-slate-100">
              <p className="text-[10px] font-medium text-slate-500">Total Sold</p>
              <p className="mt-1 text-sm font-bold text-emerald-700">
                {house.totalSoldKwh.toString()} kWh
              </p>
            </div>
            <div className="rounded-xl bg-[#F8FAFC] p-2.5 ring-1 ring-slate-100">
              <p className="text-[10px] font-medium text-slate-500">Total Earned</p>
              <p className="mt-1 flex items-center gap-1 text-sm font-bold text-amber-700">
                <Coins className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                {Number(formatEther(house.totalEarnedWei)).toFixed(4)}
              </p>
            </div>
          </div>

          {/* List Solar Surplus Form */}
          <form
            onSubmit={handleListingSubmit}
            className="rounded-xl border border-slate-200/80 bg-[#FAFBFD] p-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                List Solar Surplus
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                <Award className="h-3 w-3" />
                Est: {estimatedTotalAvax} AVAX
              </span>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="list-kwh" className="block text-[11px] font-semibold text-slate-600">
                  kWh to Sell
                </label>
                <input
                  id="list-kwh"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={kwhAmount}
                  onChange={(e) => setKwhAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="list-price" className="block text-[11px] font-semibold text-slate-600">
                  Price / kWh (AVAX)
                </label>
                <input
                  id="list-price"
                  type="text"
                  inputMode="decimal"
                  required
                  value={priceAvax}
                  onChange={(e) => setPriceAvax(e.target.value)}
                  placeholder="0.001"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            {formError && <p className="mt-2 text-xs font-medium text-rose-600">{formError}</p>}

            <p className="mt-2.5 text-[11px] text-slate-500">
              Default <code className="font-mono text-indigo-700">0.001 AVAX/kWh</code> (~Rs. 24/kWh P2P vs. Rs. 58/kWh peak)
            </p>

            <button
              type="submit"
              disabled={isBusy}
              className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isBusy && txFeedback.targetId === "list" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <PlusCircle className="h-4 w-4" />
              )}
              Publish Listing on Fuji
            </button>
          </form>
        </div>
      )}

      {/* Inline Transaction Status */}
      {showInlineTx && (
        <div
          className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-xs ${
            txFeedback.stage === "error"
              ? "border-rose-200 bg-rose-50 text-rose-700"
              : txFeedback.stage === "settled"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-indigo-200 bg-indigo-50 text-indigo-700"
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
