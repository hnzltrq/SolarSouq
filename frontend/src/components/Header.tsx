import { AlertCircle, Droplets, ExternalLink, RefreshCw, Settings2, Sun, Wallet } from "lucide-react";
import { formatEther, type Address } from "viem";
import {
  formatShortAddress,
  FUJI_CHAIN_ID,
  FUJI_FAUCET_URL,
  snowtraceAddressUrl,
} from "../contracts/config";

interface HeaderProps {
  account: Address | null;
  chainId: number | null;
  balanceWei: bigint | null;
  isConnecting: boolean;
  isSwitchingNetwork: boolean;
  contractAddress: Address | null;
  contractSource: "env" | "localStorage" | "none";
  onConnect: () => void;
  onSwitchToFuji: () => void;
  onRefresh: () => void;
  isRefreshing: boolean;
  onOpenContractModal: () => void;
}

export function Header({
  account,
  chainId,
  balanceWei,
  isConnecting,
  isSwitchingNetwork,
  contractAddress,
  contractSource,
  onConnect,
  onSwitchToFuji,
  onRefresh,
  isRefreshing,
  onOpenContractModal,
}: HeaderProps) {
  const isWrongNetwork = Boolean(account && chainId !== null && chainId !== FUJI_CHAIN_ID);
  const formattedAvax =
    balanceWei !== null ? Number(formatEther(balanceWei)).toFixed(4) : "0.0000";

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        {/* Brand + Network Pill */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 via-amber-500 to-emerald-500 text-slate-950 shadow-lg shadow-amber-500/20">
              <Sun className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
                  Solar Souk
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  Avalanche Fuji • {FUJI_CHAIN_ID}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Decentralized Neighborhood Solar Energy Marketplace on Avalanche
              </p>
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          {/* Active Contract Pill */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 px-2.5 py-1.5 text-xs">
            <button
              type="button"
              onClick={onOpenContractModal}
              title="Configure Fuji Contract Address"
              className="inline-flex items-center gap-1.5 text-slate-300 transition hover:text-amber-300"
            >
              <Settings2 className="h-3.5 w-3.5 text-slate-400" />
              {contractAddress ? (
                <span className="font-mono text-slate-200">
                  {formatShortAddress(contractAddress)}
                </span>
              ) : (
                <span className="text-amber-300">Set Contract</span>
              )}
            </button>
            {contractAddress && (
              <>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wider text-slate-400">
                  {contractSource === "env" ? "ENV" : "LOCAL"}
                </span>
                <a
                  href={snowtraceAddressUrl(contractAddress)}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="View contract on Snowtrace Testnet"
                  className="text-slate-400 transition hover:text-amber-300"
                >
                  <ExternalLink className="h-3 w-3" />
                </a>
              </>
            )}
          </div>

          {/* Fuji Faucet Link */}
          <a
            href={FUJI_FAUCET_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 hover:text-white"
          >
            <Droplets className="h-3.5 w-3.5 text-sky-400" />
            Fuji Faucet
            <ExternalLink className="h-3 w-3 text-slate-500" />
          </a>

          {/* Refresh Button */}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing || !contractAddress}
            title="Refresh on-chain state"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:border-slate-700 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-amber-400" : ""}`} />
            <span className="hidden sm:inline">Sync</span>
          </button>

          {/* Wrong Network Guard or Wallet Button */}
          {isWrongNetwork ? (
            <button
              type="button"
              onClick={onSwitchToFuji}
              disabled={isSwitchingNetwork}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg shadow-rose-500/20 transition hover:bg-rose-400 disabled:opacity-60"
            >
              <AlertCircle className="h-4 w-4" />
              {isSwitchingNetwork ? "Switching..." : "Switch to Avalanche Fuji"}
            </button>
          ) : account ? (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs">
              <span className="font-semibold text-emerald-300">{formattedAvax} AVAX</span>
              <span className="h-3 w-px bg-emerald-500/30" />
              <a
                href={snowtraceAddressUrl(account)}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-slate-100 hover:text-amber-300"
              >
                {formatShortAddress(account)}
              </a>
            </div>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              disabled={isConnecting}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-60"
            >
              <Wallet className="h-3.5 w-3.5" />
              {isConnecting ? "Connecting..." : "Connect Wallet"}
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
