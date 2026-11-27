import {
  AlertCircle,
  Droplets,
  ExternalLink,
  RefreshCw,
  Search,
  Settings2,
  Sun,
  Wallet,
  X,
} from "lucide-react";
import { formatEther, type Address } from "viem";
import {
  formatShortAddress,
  FUJI_CHAIN_ID,
  FUJI_FAUCET_URL,
  snowtraceAddressUrl,
} from "../contracts/config";

export type NavTabId = "all" | "available" | "house" | "trades";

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
  searchQuery: string;
  onSearchChange: (value: string) => void;
  activeNavTab: NavTabId;
  onSelectNavTab: (tab: NavTabId) => void;
  activeListingsCount: number;
}

const NAV_TABS: { id: NavTabId; label: string }[] = [
  { id: "all", label: "All Listings" },
  { id: "available", label: "Available kWh" },
  { id: "house", label: "My House" },
  { id: "trades", label: "Recent Trades" },
];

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
  searchQuery,
  onSearchChange,
  activeNavTab,
  onSelectNavTab,
  activeListingsCount,
}: HeaderProps) {
  const isWrongNetwork = Boolean(account && chainId !== null && chainId !== FUJI_CHAIN_ID);
  const formattedAvax =
    balanceWei !== null ? Number(formatEther(balanceWei)).toFixed(4) : "0.0000";

  return (
    <header className="sticky top-0 z-30 shadow-sm">
      {/* Deep Indigo Primary Header */}
      <div className="relative overflow-hidden bg-gradient-to-r from-[#281E78] via-[#34299B] to-[#4338CA] text-white">
        {/* Subtle geometric edge accents matching reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-white/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -bottom-20 h-56 w-56 rounded-full bg-indigo-400/15"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-24 top-0 h-24 w-24 rotate-45 rounded-2xl bg-white/[0.04]"
        />

        <div className="relative mx-auto flex max-w-7xl flex-col gap-3.5 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-6 lg:px-8">
          {/* Left: Brand Mark */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-amber-300 ring-1 ring-white/25 backdrop-blur-sm">
                <Sun className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold tracking-tight text-white">
                    Solar Souk
                  </h1>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-100 ring-1 ring-white/20">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Avalanche Fuji • {FUJI_CHAIN_ID}
                  </span>
                </div>
                <p className="text-[11px] text-indigo-200">
                  Decentralized Neighborhood Solar Energy Marketplace
                </p>
              </div>
            </div>
          </div>

          {/* Center: Search / Filter Bar */}
          <div className="relative flex-1 lg:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-indigo-200" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search sector, neighborhood, or seller house..."
              aria-label="Filter active solar listings by house or sector"
              className="w-full rounded-full border border-white/20 bg-white/15 py-2 pl-10 pr-9 text-xs text-white placeholder:text-indigo-200/80 backdrop-blur-sm transition focus:border-white/40 focus:bg-white/20 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange("")}
                aria-label="Clear listing filter"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-indigo-200 hover:bg-white/15 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Right: Contract, Faucet, Sync & Wallet Controls */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Active Contract Pill */}
            <div className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs ring-1 ring-white/15">
              <button
                type="button"
                onClick={onOpenContractModal}
                title="Configure Fuji Contract Address"
                className="inline-flex items-center gap-1.5 text-indigo-100 transition hover:text-white"
              >
                <Settings2 className="h-3.5 w-3.5 text-indigo-200" />
                {contractAddress ? (
                  <span className="font-mono font-medium text-white">
                    {formatShortAddress(contractAddress)}
                  </span>
                ) : (
                  <span className="font-medium text-amber-200">Set Contract</span>
                )}
              </button>
              {contractAddress && (
                <>
                  <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-indigo-100">
                    {contractSource === "env" ? "ENV" : "LOCAL"}
                  </span>
                  <a
                    href={snowtraceAddressUrl(contractAddress)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View contract on Snowtrace Testnet"
                    className="text-indigo-200 transition hover:text-white"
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
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100 ring-1 ring-white/15 transition hover:bg-white/20 hover:text-white"
            >
              <Droplets className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden sm:inline">Fuji Faucet</span>
              <ExternalLink className="h-3 w-3 text-indigo-200" />
            </a>

            {/* Refresh Button */}
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing || !contractAddress}
              title="Refresh on-chain state"
              className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-indigo-100 ring-1 ring-white/15 transition hover:bg-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin text-amber-300" : ""}`}
              />
              <span className="hidden sm:inline">Sync</span>
            </button>

            {/* Wrong Network Guard or Wallet Button */}
            {isWrongNetwork ? (
              <button
                type="button"
                onClick={onSwitchToFuji}
                disabled={isSwitchingNetwork}
                className="inline-flex items-center gap-1.5 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-600 disabled:opacity-60"
              >
                <AlertCircle className="h-4 w-4" />
                {isSwitchingNetwork ? "Switching..." : "Switch to Avalanche Fuji"}
              </button>
            ) : account ? (
              <div className="flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs text-slate-900 shadow-sm">
                <span className="font-bold text-indigo-700">{formattedAvax} AVAX</span>
                <span className="h-3 w-px bg-slate-200" />
                <a
                  href={snowtraceAddressUrl(account)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono font-semibold text-slate-700 hover:text-indigo-700"
                >
                  {formatShortAddress(account)}
                </a>
              </div>
            ) : (
              <button
                type="button"
                onClick={onConnect}
                disabled={isConnecting}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-bold text-indigo-900 shadow-sm transition hover:bg-indigo-50 disabled:opacity-60"
              >
                <Wallet className="h-3.5 w-3.5 text-indigo-700" />
                {isConnecting ? "Connecting..." : "Connect Wallet"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Secondary Navigation / Filter Strip */}
      <div className="border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:px-6 lg:px-8">
          <nav aria-label="Marketplace sections" className="flex flex-wrap items-center gap-1.5">
            {NAV_TABS.map((tab) => {
              const isActive = activeNavTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSelectNavTab(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200/80"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  {tab.label}
                  {tab.id === "available" && (
                    <span className="ml-1.5 rounded-full bg-indigo-600/10 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      {activeListingsCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2 text-[11px] text-slate-500 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              P2P Net-Metering Active
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
