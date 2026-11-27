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
    <section className="rounded-2xl border border-slate-800 bg-slate-900/75 p-5 shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-bold text-white">On-Chain Settlement Ledger</h2>
          <p className="text-xs text-slate-400">
            Immutable P2P microgrid settlements fetched via <code className="text-amber-300">getRecentTrades(20)</code> on Avalanche Fuji.
          </p>
        </div>
        {contractAddress && (
          <a
            href={`${snowtraceAddressUrl(contractAddress)}#events`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-amber-500/40 hover:text-amber-300"
          >
            All Contract Events
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {trades.length === 0 ? (
        <div className="mt-5 rounded-xl border border-dashed border-slate-800 bg-slate-950/60 p-8 text-center">
          <Receipt className="mx-auto h-7 w-7 text-slate-500" />
          <p className="mt-2 text-sm font-medium text-slate-300">
            No Settled Neighborhood Trades Yet
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Completed P2P solar purchases will appear here with AVAX settlement amounts and Snowtrace links.
          </p>
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4">Trade</th>
                <th className="py-2.5 pr-4">Seller &rarr; Buyer</th>
                <th className="py-2.5 pr-4">Energy Traded</th>
                <th className="py-2.5 pr-4">AVAX Settled</th>
                <th className="py-2.5 pr-4">Timestamp</th>
                <th className="py-2.5 text-right">Explorer</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {trades.map((trade) => {
                const tradeKey = trade.id.toString();
                const sessionTxHash = tradeTxHashMap[tradeKey];
                const explorerHref = sessionTxHash
                  ? snowtraceTxUrl(sessionTxHash)
                  : contractAddress
                  ? `${snowtraceAddressUrl(contractAddress)}#events`
                  : snowtraceAddressUrl(trade.buyer);

                return (
                  <tr key={tradeKey} className="text-slate-200 hover:bg-slate-800/30">
                    <td className="py-3 pr-4 font-mono">
                      <span className="rounded bg-slate-800 px-2 py-0.5 text-amber-300">
                        #{tradeKey}
                      </span>
                      <span className="ml-1.5 text-[11px] text-slate-500">
                        (Listing #{trade.listingId.toString()})
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-mono">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={snowtraceAddressUrl(trade.seller)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-emerald-300 hover:underline"
                        >
                          {formatShortAddress(trade.seller)}
                        </a>
                        <ArrowRight className="h-3 w-3 text-slate-500" />
                        <a
                          href={snowtraceAddressUrl(trade.buyer)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sky-300 hover:underline"
                        >
                          {formatShortAddress(trade.buyer)}
                        </a>
                      </div>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-white">
                      {trade.kwhAmount.toString()} kWh
                    </td>
                    <td className="py-3 pr-4 font-semibold text-amber-300">
                      {formatEther(trade.totalPaidWei)} AVAX
                    </td>
                    <td className="py-3 pr-4 text-slate-400">
                      {formatTimestamp(trade.timestamp)}
                    </td>
                    <td className="py-3 text-right">
                      <a
                        href={explorerHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-amber-300 hover:underline"
                      >
                        Snowtrace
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
