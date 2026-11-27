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
  searchQuery?: string;
  isRegistered?: boolean;
  onQuickListClick?: () => void;
}

export function MarketplaceGrid({
  listings,
  account,
  isCorrectChain,
  contractAddress,
  txFeedback,
  onBuyEnergy,
  onCancelListing,
  searchQuery = "",
  isRegistered = false,
  onQuickListClick,
}: MarketplaceGridProps) {
  const [qtyMap, setQtyMap] = useState<Record<string, number>>({});

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const activeListings = listings
    .filter((l) => l.active && l.remainingKwh > 0n)
    .filter((l) => {
      if (!normalizedQuery) return true;
      return (
        l.sellerName.toLowerCase().includes(normalizedQuery) ||
        l.sector.toLowerCase().includes(normalizedQuery) ||
        l.id.toString().includes(normalizedQuery)
      );
    })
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
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            Available Solar Listings
          </h2>
          <p className="text-xs text-slate-500">
            Peer-to-peer excess rooftop solar kWh settled atomically in AVAX on Fuji.
          </p>
        </div>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
          {activeListings.length} Active {activeListings.length === 1 ? "Listing" : "Listings"}
        </span>
      </div>

      {/* Global Marketplace Tx Feedback Banner */}
      {txFeedback.stage !== "idle" &&
        txFeedback.targetId?.startsWith("market-") && (
          <div
            className={`mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-4 py-3 text-xs ${
              txFeedback.stage === "error"
                ? "border-rose-200 bg-rose-50 text-rose-700"
                : txFeedback.stage === "settled"
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-indigo-200 bg-indigo-50 text-indigo-700"
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {txFeedback.stage === "settled" ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              ) : txFeedback.stage !== "error" ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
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
        <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <Sun className="mx-auto h-8 w-8 text-amber-500" />
          <p className="mt-2 text-sm font-semibold text-slate-800">
            Waiting for Fuji Contract Address
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Once configured via <code className="font-mono text-indigo-700">VITE_CONTRACT_ADDRESS</code> or the setup banner, live neighbor listings will appear here.
          </p>
        </div>
      ) : activeListings.length === 0 ? (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center sm:col-span-2">
            <Sun className="mx-auto h-8 w-8 text-amber-500" />
            <p className="mt-2 text-sm font-semibold text-slate-800">
              {normalizedQuery ? "No Matching Solar Listings" : "No Active Solar Listings Yet"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {normalizedQuery
                ? `No active listings matched "${searchQuery}". Clear the search bar to view all offers.`
                : "Register your house and publish surplus kWh from the Pakistan Solar Simulator to open the neighborhood market."}
            </p>
          </div>
          {account && isRegistered && onQuickListClick && (
            <button
              type="button"
              onClick={onQuickListClick}
              className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/40 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50 sm:col-span-2"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-2 text-sm font-bold text-indigo-900">List Solar Surplus</span>
              <span className="mt-0.5 text-xs text-indigo-600">
                Publish excess kWh from your rooftop inverter
              </span>
            </button>
          )}
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
              >
                <div>
                  {/* Card Top */}
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-[11px] font-bold text-indigo-700">
                          #{listing.id.toString()}
                        </span>
                        {isSeller && (
                          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Your Listing
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-slate-900 sm:text-base">
                        {listing.sellerName}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-indigo-500" />
                        {listing.sector}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="inline-block rounded-full bg-indigo-700 px-3 py-1 text-xs font-bold text-white shadow-sm">
                        {unitAvax} AVAX
                      </span>
                      <p className="mt-1 text-[10px] font-medium text-slate-400">per kWh</p>
                    </div>
                  </div>

                  {/* Availability Bar */}
                  <div className="mt-4 rounded-xl bg-[#F8FAFC] p-3 ring-1 ring-slate-100">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-500">Available Surplus</span>
                      <span className="font-bold text-slate-900">
                        {listing.remainingKwh.toString()} / {listing.totalKwh.toString()} kWh
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500"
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
                <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                  {isSeller ? (
                    <button
                      type="button"
                      disabled={!isCorrectChain || isTxBusy}
                      onClick={() => onCancelListing(listing.id)}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-50"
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
                        <div className="flex items-center rounded-xl border border-slate-200 bg-[#F8FAFC] p-1">
                          <button
                            type="button"
                            onClick={() => setQty(listing, qty - 1)}
                            disabled={qty <= 1}
                            aria-label="Decrease kWh"
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40"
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
                            className="w-12 bg-transparent text-center text-xs font-bold text-slate-900 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setQty(listing, qty + 1)}
                            disabled={qty >= Number(listing.remainingKwh)}
                            aria-label="Increase kWh"
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-white hover:text-slate-900 disabled:opacity-40"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <div className="text-right">
                          <p className="text-[11px] text-slate-500">Exact Total</p>
                          <p className="text-sm font-bold text-slate-900">{totalAvax} AVAX</p>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!account || !isCorrectChain || isTxBusy}
                        onClick={() => onBuyEnergy(listing.id, BigInt(qty), totalCostWei)}
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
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

          {/* Dashed "+ List Solar" Quick-Action Card when connected & registered */}
          {account && isRegistered && contractAddress && onQuickListClick && (
            <button
              type="button"
              onClick={onQuickListClick}
              className="flex min-h-[210px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-indigo-200 bg-indigo-50/35 p-6 text-center transition hover:border-indigo-400 hover:bg-indigo-50/80"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white shadow-sm">
                <Plus className="h-5 w-5" />
              </span>
              <span className="mt-3 text-sm font-bold text-indigo-950">List Solar</span>
              <span className="mt-1 max-w-[190px] text-xs text-indigo-700/80">
                Publish excess rooftop kWh to neighbors on Fuji
              </span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
