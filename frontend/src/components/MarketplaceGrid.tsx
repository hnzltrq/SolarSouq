import { useState } from "react";
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Minus,
  Plus,
  ShoppingBag,
  Sun,
} from "lucide-react";
import { formatEther, type Address } from "viem";
import { snowtraceTxUrl } from "../contracts/config";
import type { EnergyListing, TxFeedback } from "../types/solarSouk";

interface MarketplaceGridProps {
  listings: EnergyListing[];
  account: Address | null;
  isCorrectChain: boolean;
  contractAddress: Address | null;
  txFeedback: TxFeedback;
  onBuyEnergy: (listingId: bigint, kwhToBuy: bigint, totalValueWei: bigint) => Promise<void>;
  onCancelListing: (listingId: bigint) => Promise<void>;
}

export function MarketplaceGrid({
  listings,
  account,
  isCorrectChain,
  contractAddress,
  txFeedback,
  onBuyEnergy,
  onCancelListing,
}: MarketplaceGridProps) {
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});

  const activeListings = listings
    .filter((l) => l.active && l.remainingKwh > 0n)
    .sort((a, b) => Number(b.id - a.id));

  const isTxBusy =
    txFeedback.stage === "confirming" || txFeedback.stage === "finalizing";

  const getQty = (listing: EnergyListing) => {
    const key = listing.id.toString();
    const maxKwh = Number(listing.remainingKwh);
    const current = qtyMap[key] ?? 1;
    return Math.min(Math.max(1, current), Math.max(1, maxKwh));
  };

  const setQty = (listing: EnergyListing, nextVal: number) => {
    const maxKwh = Number(listing.remainingKwh);
    const clamped = Math.min(Math.max(1, nextVal), Math.max(1, maxKwh));
    setQtyMap((prev) => ({ ...prev, [listing.id.toString()]: clamped }));
  };

  return (
    <section
      id="marketplace-grid"
      className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white">
            Live Solar Souk Neighborhood Marketplace
          </h2>
          <p className="text-xs text-slate-400">
            Purchase real-time excess solar kWh directly from nearby rooftops settled atomically in AVAX.
          </p>
        </div>
        <span className="rounded-full border border-slate-700 bg-slate-950 px-3 py-1 text-xs font-medium text-slate-300">
          {activeListings.length} Active {activeListings.length === 1 ? "Listing" : "Listings"}
        </span>
      </div>

      {/* Global Marketplace Tx Feedback Banner */}
      {txFeedback.stage !== "idle" &&
        txFeedback.targetId?.startsWith("market-") && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
              txFeedback.stage === "error"
                ? "border-rose-500/40 bg-rose-950/30 text-rose-200"
                : txFeedback.stage === "settled"
                ? "border-emerald-500/40 bg-emerald-950/30 text-emerald-200"
                : "border-amber-500/40 bg-amber-950/30 text-amber-200"
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {txFeedback.stage === "settled" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              ) : txFeedback.stage !== "error" ? (
                <Loader2 className="h-4 w-4 animate-spin text-amber-400" />
              ) : null}
              <span>{txFeedback.message}</span>
            </div>
            {txFeedback.txHash && (
              <a
                href={snowtraceTxUrl(txFeedback.txHash)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-mono font-semibold underline hover:opacity-80"
              >
                {txFeedback.txHash.slice(0, 10)}...{txFeedback.txHash.slice(-6)}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        )}

      {!contractAddress ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-8 text-center">
          <Sun className="mx-auto h-8 w-8 text-amber-400/70" />
          <p className="mt-2 text-sm font-semibold text-slate-200">
            Waiting for Fuji Contract Address
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Once configured via <code className="text-amber-300">VITE_CONTRACT_ADDRESS</code> or the setup banner, live neighbor listings will appear here.
          </p>
        </div>
      ) : activeListings.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-8 text-center">
          <Sun className="mx-auto h-8 w-8 text-amber-400/70" />
          <p className="mt-2 text-sm font-semibold text-slate-200">
            No Active Solar Listings Yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Register your house above and publish surplus kWh from the Pakistan Solar Simulator to open the neighborhood market.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {activeListings.map((listing) => {
            const isSeller = Boolean(
              account && account.toLowerCase() === listing.seller.toLowerCase()
            );
            const qty = getQty(listing);
            const totalCostWei = BigInt(qty) * listing.pricePerKwhWei;
            const unitAvax = formatEther(listing.pricePerKwhWei);
            const totalAvax = formatEther(totalCostWei);
            const targetKey = `market-${listing.id.toString()}`;
            const isThisBusy = isTxBusy && txFeedback.targetId === targetKey;

            return (
              <article
                key={listing.id.toString()}
                className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-950/85 p-4 transition hover:border-amber-500/40"
              >
                <div>
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-amber-500/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300">
                          #{listing.id.toString()}
                        </span>
                        {isSeller && (
                          <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                            Your Listing
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-base font-bold text-white">
                        {listing.sellerName}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                        <MapPin className="h-3.5 w-3.5 text-amber-400" />
                        {listing.sector}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">Price / kWh</p>
                      <p className="text-sm font-bold text-amber-300">
                        {unitAvax} AVAX
                      </p>
                    </div>
                  </div>

                  {/* Availability Bar */}
                  <div className="mt-4 rounded-xl border border-slate-800/80 bg-slate-900/70 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Available Surplus</span>
                      <span className="font-bold text-emerald-300">
                        {listing.remainingKwh.toString()} / {listing.totalKwh.toString()} kWh
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400"
                        style={{
                          width: `${Math.max(
                            4,
                            Math.min(
                              100,
                              Math.round(
                                (Number(listing.remainingKwh) /
                                  Math.max(1, Number(listing.totalKwh))) *
                                  100
                              )
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-4 space-y-3 border-t border-slate-800/80 pt-3">
                  {isSeller ? (
                    <button
                      type="button"
                      disabled={!isCorrectChain || isTxBusy}
                      onClick={() => onCancelListing(listing.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isThisBusy ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Ban className="h-4 w-4" />
                      )}
                      Cancel Listing
                    </button>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900 p-1">
                          <button
                            type="button"
                            onClick={() => setQty(listing, qty - 1)}
                            disabled={qty <= 1}
                            aria-label="Decrease kWh"
                            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <input
                            type="number"
                            min={1}
                            max={Number(listing.remainingKwh)}
                            value={qty}
                            onChange={(e) => setQty(listing, parseInt(e.target.value, 10) || 1)}
                            aria-label="kWh quantity to buy"
                            className="w-14 bg-transparent text-center text-xs font-bold text-white focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setQty(listing, qty + 1)}
                            disabled={qty >= Number(listing.remainingKwh)}
                            aria-label="Increase kWh"
                            className="rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-[11px] text-slate-400">Exact Total</p>
                          <p className="text-sm font-bold text-white">{totalAvax} AVAX</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!account || !isCorrectChain || isTxBusy}
                        onClick={() => onBuyEnergy(listing.id, BigInt(qty), totalCostWei)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-amber-500/15 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {isThisBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <ShoppingBag className="h-4 w-4" />
                        )}
                        {!account
                          ? "Connect Wallet to Buy"
                          : !isCorrectChain
                          ? "Switch to Fuji to Buy"
                          : `Buy Solar Power (${qty} kWh)`}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
