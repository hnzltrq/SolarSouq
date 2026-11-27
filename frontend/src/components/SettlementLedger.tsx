import { ArrowRight, ExternalLink, Receipt } from "lucide-react";
import { formatEther, type Address } from "viem";
import {
  formatShortAddress,
  snowtraceAddressUrl,
  snowtraceTxUrl,
} from "../contracts/config";
import type { EnergyTrade } from "../types/solarSouk";

interface SettlementLedgerProps {
  trades: EnergyTrade[];
  contractAddress: Address | null;
  tradeTxHashMap: Record<string, `0x${string}`>;
}

export function SettlementLedger({
  trades,
  contractAddress,
  tradeTxHashMap,
}: SettlementLedgerProps) {
  const formatTimestamp = (ts: bigint) => {
    const ms = Number(ts) * 1000;
    if (!ms) return "—";
    return new Date(ms).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <section
      id="settlement-ledger"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_10px_-3px_rgba(15,23,42,0.06)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 sm:text-lg">
            Recent Trades & Settlement Ledger
          </h2>
          <p className="text-xs text-slate-500">
            Immutable P2P microgrid settlements via{" "}
            <code className="font-mono text-indigo-700">getRecentTrades(20)</code> on Avalanche Fuji.
          </p>
        </div>
        {contractAddress && (
          <a
            href={`${snowtraceAddressUrl(contractAddress)}#events`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
          >
            All Contract Events
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {trades.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
          <Receipt className="mx-auto h-7 w-7 text-slate-400" />
          <p className="mt-2 text-sm font-semibold text-slate-800">
            No Settled Neighborhood Trades Yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Completed P2P solar purchases will appear here with AVAX settlement amounts and Snowtrace links.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-y-2 text-left text-xs">
            <thead>
              <tr className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="px-3 pb-1">Trade</th>
                <th className="px-3 pb-1">Seller &rarr; Buyer</th>
                <th className="px-3 pb-1">Energy</th>
                <th className="px-3 pb-1">Settled</th>
                <th className="px-3 pb-1">Time</th>
                <th className="px-3 pb-1 text-right">Status / Tx</th>
              </tr>
            </thead>
            <tbody>
              {trades.map((trade) => {
                const tradeKey = trade.id.toString();
                const sessionTxHash = tradeTxHashMap[tradeKey];
                const explorerHref = sessionTxHash
                  ? snowtraceTxUrl(sessionTxHash)
                  : contractAddress
                  ? `${snowtraceAddressUrl(contractAddress)}#events`
                  : snowtraceAddressUrl(trade.buyer);

                return (
                  <tr
                    key={tradeKey}
                    className="bg-[#F8FAFC] text-slate-700 transition hover:bg-indigo-50/50"
                  >
                    <td className="rounded-l-xl px-3 py-3 font-mono">
                      <span className="rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                        #{tradeKey}
                      </span>
                      <span className="ml-1.5 text-[11px] text-slate-400">
                        L#{trade.listingId.toString()}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-mono">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={snowtraceAddressUrl(trade.seller)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-indigo-700 hover:underline"
                        >
                          {formatShortAddress(trade.seller)}
                        </a>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <a
                          href={snowtraceAddressUrl(trade.buyer)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-medium text-slate-700 hover:underline"
                        >
                          {formatShortAddress(trade.buyer)}
                        </a>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                        {trade.kwhAmount.toString()} kWh
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-700">
                        {formatEther(trade.totalPaidWei)} AVAX
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-500">
                      {formatTimestamp(trade.timestamp)}
                    </td>
                    <td className="rounded-r-xl px-3 py-3 text-right">
                      <a
                        href={explorerHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 font-semibold text-indigo-700 transition hover:bg-indigo-100"
                      >
                        Settled
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
