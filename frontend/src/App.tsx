import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BatteryCharging, Receipt, ShoppingBag, X } from "lucide-react";
import { decodeEventLog, isAddress, type Address } from "viem";
import { Header, type NavTabId } from "./components/Header";
import { KpiStrip } from "./components/KpiStrip";
import { MarketplaceGrid } from "./components/MarketplaceGrid";
import { ProsumerPanel } from "./components/ProsumerPanel";
import { SettlementLedger } from "./components/SettlementLedger";
import { SetupBanner } from "./components/SetupBanner";
import { SolarSimulator } from "./components/SolarSimulator";
import {
  avalancheFujiChain,
  clearLocalContractAddress,
  FUJI_CHAIN_ID,
  FUJI_CHAIN_ID_HEX,
  getWalletClient,
  PRIMARY_FUJI_RPC,
  publicClient,
  REMIX_IDE_URL,
  resolveContractAddress,
  saveLocalContractAddress,
  SNOWTRACE_BASE_URL,
} from "./contracts/config";
import { solarSoukAbi } from "./contracts/solarSoukAbi";
import type {
  EnergyListing,
  EnergyTrade,
  GridStats,
  HouseProfile,
  TxFeedback,
} from "./types/solarSouk";

const EMPTY_STATS: GridStats = {
  totalHouses: 0n,
  activeListingsCount: 0n,
  totalAvailableKwh: 0n,
  totalTradedKwh: 0n,
  totalVolumeWei: 0n,
};

function parseChainId(raw: unknown): number | null {
  if (typeof raw === "number") return raw;
  if (typeof raw === "string") {
    return raw.startsWith("0x") ? parseInt(raw, 16) : parseInt(raw, 10);
  }
  return null;
}

function getFriendlyError(err: unknown): string {
  if (err && typeof err === "object") {
    const anyErr = err as { shortMessage?: string; message?: string };
    if (anyErr.shortMessage) return anyErr.shortMessage;
    if (anyErr.message) return anyErr.message.slice(0, 140);
  }
  return "Transaction rejected or failed on Avalanche Fuji.";
}

export default function App() {
  const initialResolution = resolveContractAddress();
  const [contractAddress, setContractAddress] = useState<Address | null>(
    initialResolution.address
  );
  const [contractSource, setContractSource] = useState<"env" | "localStorage" | "none">(
    initialResolution.source
  );
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [contractModalOpen, setContractModalOpen] = useState(false);
  const [modalAddressInput, setModalAddressInput] = useState(
    initialResolution.address ?? ""
  );
  const [modalError, setModalError] = useState<string | null>(null);

  // Purely visual UI filter & navigation state
  const [searchQuery, setSearchQuery] = useState("");
  const [activeNavTab, setActiveNavTab] = useState<NavTabId>("all");

  // Wallet state
  const [account, setAccount] = useState<Address | null>(null);
  const [chainId, setChainId] = useState<number | null>(null);
  const [balanceWei, setBalanceWei] = useState<bigint | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [isSwitchingNetwork, setIsSwitchingNetwork] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);

  // On-chain state
  const [stats, setStats] = useState<GridStats>(EMPTY_STATS);
  const [listings, setListings] = useState<EnergyListing[]>([]);
  const [trades, setTrades] = useState<EnergyTrade[]>([]);
  const [house, setHouse] = useState<HouseProfile | null>(null);
  const [isLoadingHouse, setIsLoadingHouse] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [tradeTxHashMap, setTradeTxHashMap] = useState<Record<string, `0x${string}`>>({});

  // Simulator -> Prosumer listing prefill
  const [prefillKwh, setPrefillKwh] = useState<number | null>(null);
  const [prefillPrice, setPrefillPrice] = useState<string | null>(null);
  const [prefillVersion, setPrefillVersion] = useState(0);

  // Transaction feedback
  const [txFeedback, setTxFeedback] = useState<TxFeedback>({
    stage: "idle",
    message: "",
  });

  const isCorrectChain = chainId === FUJI_CHAIN_ID;

  const refreshWalletBalance = useCallback(async (addr: Address | null) => {
    if (!addr) {
      setBalanceWei(null);
      return;
    }
    try {
      const bal = await publicClient.getBalance({ address: addr });
      setBalanceWei(bal);
    } catch {
      // Ignore transient balance fetch error
    }
  }, []);

  const refreshContractData = useCallback(
    async (activeContract: Address | null, activeAccount: Address | null) => {
      if (!activeContract) {
        setStats(EMPTY_STATS);
        setListings([]);
        setTrades([]);
        setHouse(null);
        return;
      }

      setIsRefreshing(true);
      if (activeAccount) setIsLoadingHouse(true);

      try {
        const [rawStats, rawListings, rawTrades] = await Promise.all([
          publicClient.readContract({
            address: activeContract,
            abi: solarSoukAbi,
            functionName: "getGridStats",
          }),
          publicClient.readContract({
            address: activeContract,
            abi: solarSoukAbi,
            functionName: "getAllListings",
          }),
          publicClient.readContract({
            address: activeContract,
            abi: solarSoukAbi,
            functionName: "getRecentTrades",
            args: [20n],
          }),
        ]);

        setStats({
          totalHouses: rawStats[0],
          activeListingsCount: rawStats[1],
          totalAvailableKwh: rawStats[2],
          totalTradedKwh: rawStats[3],
          totalVolumeWei: rawStats[4],
        });
        setListings([...rawListings]);
        setTrades([...rawTrades]);

        if (activeAccount) {
          const rawHouse = await publicClient.readContract({
            address: activeContract,
            abi: solarSoukAbi,
            functionName: "getHouse",
            args: [activeAccount],
          });
          setHouse(rawHouse);
        } else {
          setHouse(null);
        }
      } catch (err) {
        console.error("Failed to read SolarSouk contract:", err);
      } finally {
        setIsRefreshing(false);
        setIsLoadingHouse(false);
      }
    },
    []
  );

  // Initial wallet auto-detection + event listeners
  useEffect(() => {
    const eth = window.ethereum;
    if (!eth) return;

    let mounted = true;

    const init = async () => {
      try {
        const [accountsRes, chainRes] = await Promise.all([
          eth.request({ method: "eth_accounts" }) as Promise<string[]>,
                                                          eth.request({ method: "eth_chainId" }) as Promise<string>,
        ]);
        if (!mounted) return;
        const firstAccount =
        accountsRes && accountsRes[0] && isAddress(accountsRes[0])
        ? (accountsRes[0] as Address)
        : null;
        setAccount(firstAccount);
        setChainId(parseChainId(chainRes));
      } catch {
        // Wallet locked or unavailable
      }
    };

    init();

    const handleAccountsChanged = (accounts: unknown) => {
      const list = Array.isArray(accounts) ? accounts : [];
      const next =
      typeof list[0] === "string" && isAddress(list[0])
      ? (list[0] as Address)
      : null;
      setAccount(next);
    };

    const handleChainChanged = (nextChain: unknown) => {
      setChainId(parseChainId(nextChain));
    };

    eth.on?.("accountsChanged", handleAccountsChanged);
    eth.on?.("chainChanged", handleChainChanged);

    return () => {
      mounted = false;
      eth.removeListener?.("accountsChanged", handleAccountsChanged);
      eth.removeListener?.("chainChanged", handleChainChanged);
    };
  }, []);

  // Sync balance and contract data whenever address/account/chain changes
  useEffect(() => {
    refreshWalletBalance(account);
  }, [account, chainId, refreshWalletBalance]);

  useEffect(() => {
    refreshContractData(contractAddress, account);
  }, [contractAddress, account, refreshContractData]);

  const handleConnect = async () => {
    setWalletError(null);
    if (!window.ethereum) {
      setWalletError("No EVM wallet found. Install Core Wallet or MetaMask extension.");
      return;
    }

    setIsConnecting(true);
    try {
      const accounts = (await window.ethereum.request({
        method: "eth_requestAccounts",
      })) as string[];
      const chainHex = (await window.ethereum.request({
        method: "eth_chainId",
      })) as string;

      if (accounts[0] && isAddress(accounts[0])) {
        setAccount(accounts[0] as Address);
      }
      setChainId(parseChainId(chainHex));
    } catch (err) {
      setWalletError(getFriendlyError(err));
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSwitchToFuji = async () => {
    setWalletError(null);
    if (!window.ethereum) return;
    setIsSwitchingNetwork(true);
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: FUJI_CHAIN_ID_HEX }],
      });
      setChainId(FUJI_CHAIN_ID);
    } catch (switchError: unknown) {
      const code =
      switchError && typeof switchError === "object" && "code" in switchError
        ? (switchError as { code: number }).code
        : undefined;
        if (code === 4902) {
          try {
            await window.ethereum.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: FUJI_CHAIN_ID_HEX,
                  chainName: avalancheFujiChain.name,
                  nativeCurrency: avalancheFujiChain.nativeCurrency,
                  rpcUrls: [PRIMARY_FUJI_RPC],
                  blockExplorerUrls: [SNOWTRACE_BASE_URL],
                },
              ],
            });
            setChainId(FUJI_CHAIN_ID);
          } catch (addError) {
            setWalletError(getFriendlyError(addError));
          }
        } else {
          setWalletError(getFriendlyError(switchError));
        }
    } finally {
      setIsSwitchingNetwork(false);
    }
  };

  const handleSaveContractAddress = (rawAddr: string) => {
    const saved = saveLocalContractAddress(rawAddr);
    if (saved) {
      setContractAddress(saved);
      setContractSource("localStorage");
      setModalAddressInput(saved);
      setBannerDismissed(false);
    }
  };

  const handleModalSave = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = modalAddressInput.trim();
    if (!trimmed) {
      clearLocalContractAddress();
      const envRes = resolveContractAddress();
      setContractAddress(envRes.address);
      setContractSource(envRes.source);
      setModalError(null);
      setContractModalOpen(false);
      return;
    }
    const saved = saveLocalContractAddress(trimmed);
    if (!saved) {
      setModalError("Invalid EVM address. Expected 0x followed by 40 hex characters.");
      return;
    }
    setContractAddress(saved);
    setContractSource("localStorage");
    setModalError(null);
    setContractModalOpen(false);
  };

  const executeContractWrite = async (
    targetId: string,
    fnName: "registerHouse" | "createListing" | "cancelListing" | "buyEnergy",
    args: readonly unknown[],
    value?: bigint
  ) => {
    if (!contractAddress || !account) return;

    try {
      setTxFeedback({
        stage: "confirming",
        message: "Confirm in Wallet...",
        targetId,
      });

      const walletClient = getWalletClient();
      const hash =
      fnName === "buyEnergy"
      ? await walletClient.writeContract({
        address: contractAddress,
        abi: solarSoukAbi,
        functionName: "buyEnergy",
        args: args as readonly [bigint, bigint],
        account,
        chain: avalancheFujiChain,
        value: value ?? 0n,
      })
      : await walletClient.writeContract({
        address: contractAddress,
        abi: solarSoukAbi,
        functionName: fnName,
        args: args as never,
        account,
        chain: avalancheFujiChain,
      });

      setTxFeedback({
        stage: "finalizing",
        message: "Finalizing on Fuji...",
        txHash: hash,
        targetId,
      });

      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      // Record tradeId -> txHash when EnergyTraded event is emitted
      if (fnName === "buyEnergy") {
        for (const log of receipt.logs) {
          try {
            const decoded = decodeEventLog({
              abi: solarSoukAbi,
              data: log.data,
              topics: log.topics,
            });
            if (decoded.eventName === "EnergyTraded" && "tradeId" in decoded.args) {
              const tradeIdKey = decoded.args.tradeId.toString();
              setTradeTxHashMap((prev) => ({ ...prev, [tradeIdKey]: hash }));
            }
          } catch {
            // Non-matching log
          }
        }
      }

      setTxFeedback({
        stage: "settled",
        message: "Settled on Avalanche Fuji!",
        txHash: hash,
        targetId,
      });

      await Promise.all([
        refreshContractData(contractAddress, account),
                        refreshWalletBalance(account),
      ]);
    } catch (err) {
      setTxFeedback({
        stage: "error",
        message: getFriendlyError(err),
                    targetId,
      });
    }
  };

  const handleRegisterHouse = async (
    name: string,
    sector: string,
    capacityKw: number
  ) => {
    await executeContractWrite("register", "registerHouse", [
      name,
      sector,
      BigInt(capacityKw),
    ]);
  };

  const handleCreateListing = async (kwhAmount: bigint, pricePerKwhWei: bigint) => {
    await executeContractWrite("list", "createListing", [kwhAmount, pricePerKwhWei]);
  };

  const handleBuyEnergy = async (
    listingId: bigint,
    kwhToBuy: bigint,
    totalValueWei: bigint
  ) => {
    await executeContractWrite(
      `market-${listingId.toString()}`,
                               "buyEnergy",
                               [listingId, kwhToBuy],
                               totalValueWei
    );
  };

  const handleCancelListing = async (listingId: bigint) => {
    await executeContractWrite(`market-${listingId.toString()}`, "cancelListing", [
      listingId,
    ]);
  };

  const handlePrefillListing = (kwhAmount: number, priceAvax: string) => {
    setPrefillKwh(kwhAmount);
    setPrefillPrice(priceAvax);
    setPrefillVersion((v) => v + 1);
    document.getElementById("sell-buy-options")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleJumpToMarketplace = () => {
    document.getElementById("marketplace-grid")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSelectNavTab = (tab: NavTabId) => {
    setActiveNavTab(tab);
    if (tab === "available") {
      document.getElementById("marketplace-grid")?.scrollIntoView({ behavior: "smooth" });
    } else if (tab === "house") {
      document.getElementById("energy-production-status")?.scrollIntoView({ behavior: "smooth" });
    } else if (tab === "trades") {
      document.getElementById("transaction-ledger")?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const activeListingsCount = listings.filter((l) => l.active && l.remainingKwh > 0n).length;

  return (
    <div className="min-h-screen bg-[#F5F6FA] text-slate-900">
    {/* Dismissible Setup Banner when no contract address is active */}
    {!contractAddress && !bannerDismissed && (
      <SetupBanner
      onSaveAddress={handleSaveContractAddress}
      onDismiss={() => setBannerDismissed(true)}
      />
    )}

    <Header
    account={account}
    chainId={chainId}
    balanceWei={balanceWei}
    isConnecting={isConnecting}
    isSwitchingNetwork={isSwitchingNetwork}
    contractAddress={contractAddress}
    contractSource={contractSource}
    onConnect={handleConnect}
    onSwitchToFuji={handleSwitchToFuji}
    onRefresh={() => {
      refreshContractData(contractAddress, account);
      refreshWalletBalance(account);
    }}
    isRefreshing={isRefreshing}
    onOpenContractModal={() => {
      setModalAddressInput(contractAddress ?? "");
      setModalError(null);
      setContractModalOpen(true);
    }}
    searchQuery={searchQuery}
    onSearchChange={setSearchQuery}
    activeNavTab={activeNavTab}
    onSelectNavTab={handleSelectNavTab}
    activeListingsCount={activeListingsCount}
    />

    {/* Wallet Errors */}
    {walletError && (
      <div className="mx-auto mt-3 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-700">
      <span>{walletError}</span>
      <button
      type="button"
      onClick={() => setWalletError(null)}
      className="text-rose-500 hover:text-rose-800"
      >
      <X className="h-4 w-4" />
      </button>
      </div>
      </div>
    )}

    {/* Main Content: 3-Section Vertical Flow */}
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
    {/* 1. Energy Production & Home Status */}
    <section
    id="energy-production-status"
    aria-labelledby="section-energy-status-heading"
    className="space-y-4"
    >
    <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex items-center gap-2.5">
    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white shadow-sm">
    1
    </span>
    <div>
    <h2
    id="section-energy-status-heading"
    className="text-sm font-bold uppercase tracking-wider text-slate-800"
    >
    Energy Production &amp; Home Status
    </h2>
    <p className="text-xs text-slate-500">
    Neighborhood surplus metrics, Pakistan rooftop generation curve, and house meter status.
    </p>
    </div>
    </div>
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-indigo-700 ring-1 ring-slate-200/80">
    <BatteryCharging className="h-3.5 w-3.5 text-emerald-600" />
    Step 1 of 3
    </span>
    </div>

    <KpiStrip stats={stats} hasContract={Boolean(contractAddress)} />

    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
    <div className="lg:col-span-7">
    <SolarSimulator
    onPrefillListing={handlePrefillListing}
    onJumpToMarketplace={handleJumpToMarketplace}
    />
    </div>
    <div id="prosumer-panel" className="lg:col-span-5">
    <ProsumerPanel
    account={account}
    isCorrectChain={isCorrectChain}
    contractAddress={contractAddress}
    house={house}
    isLoadingHouse={isLoadingHouse}
    prefillKwh={prefillKwh}
    prefillPrice={prefillPrice}
    prefillVersion={prefillVersion}
    txFeedback={txFeedback}
    onRegisterHouse={handleRegisterHouse}
    onCreateListing={handleCreateListing}
    onConnect={handleConnect}
    onSwitchToFuji={handleSwitchToFuji}
    />
    </div>
    </div>
    </section>

    <hr className="border-slate-200/80" />

    {/* 2. Sell & Buy Options */}
    <section
    id="sell-buy-options"
    aria-labelledby="section-sell-buy-heading"
    className="space-y-4"
    >
    <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex items-center gap-2.5">
    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white shadow-sm">
    2
    </span>
    <div>
    <h2
    id="section-sell-buy-heading"
    className="text-sm font-bold uppercase tracking-wider text-slate-800"
    >
    Sell &amp; Buy Options
    </h2>
    <p className="text-xs text-slate-500">
    Buy surplus solar kWh directly from neighbors or list excess energy for AVAX settlement.
    </p>
    </div>
    </div>
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-emerald-700 ring-1 ring-slate-200/80">
    <ShoppingBag className="h-3.5 w-3.5 text-emerald-600" />
    Step 2 of 3
    </span>
    </div>

    <MarketplaceGrid
    listings={listings}
    account={account}
    isCorrectChain={isCorrectChain}
    contractAddress={contractAddress}
    txFeedback={txFeedback}
    onBuyEnergy={handleBuyEnergy}
    onCancelListing={handleCancelListing}
    searchQuery={searchQuery}
    isRegistered={Boolean(house?.isRegistered)}
    onQuickListClick={() =>
      document.getElementById("prosumer-panel")?.scrollIntoView({ behavior: "smooth" })
    }
    />
    </section>

    <hr className="border-slate-200/80" />

    {/* 3. Transaction Ledger */}
    <section
    id="transaction-ledger"
    aria-labelledby="section-ledger-heading"
    className="space-y-4"
    >
    <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex items-center gap-2.5">
    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-800 text-xs font-bold text-white shadow-sm">
    3
    </span>
    <div>
    <h2
    id="section-ledger-heading"
    className="text-sm font-bold uppercase tracking-wider text-slate-800"
    >
    Transaction Ledger
    </h2>
    <p className="text-xs text-slate-500">
    Verifiable on-chain trade settlements and Snowtrace explorer links on Avalanche Fuji.
    </p>
    </div>
    </div>
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-slate-700 ring-1 ring-slate-200/80">
    <Receipt className="h-3.5 w-3.5 text-indigo-600" />
    Step 3 of 3
    </span>
    </div>

    <SettlementLedger
    trades={trades}
    contractAddress={contractAddress}
    tradeTxHashMap={tradeTxHashMap}
    />
    </section>
    </main>

    {/* Footer */}
    <footer className="mt-10 border-t border-slate-200/80 bg-white/70 py-6 text-center text-xs text-slate-500">
    Solar Souk • Peer-to-Peer Residential Solar Marketplace for Pakistan • Avalanche Fuji Testnet (43113)
    </footer>

    {/* Contract Settings Modal */}
    {contractModalOpen && (
      <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="contract-modal-title"
      >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
      <div className="flex items-center justify-between">
      <h3 id="contract-modal-title" className="text-base font-bold text-slate-900">
      Fuji Contract Address Override
      </h3>
      <button
      type="button"
      onClick={() => setContractModalOpen(false)}
      className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
      >
      <X className="h-4 w-4" />
      </button>
      </div>
      <p className="mt-1.5 text-xs text-slate-500">
      Paste a deployed <code className="font-mono text-indigo-700">SolarSouk</code> address on Avalanche Fuji from{" "}
      <a
      href={REMIX_IDE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-indigo-700 underline"
      >
      Remix IDE
      </a>
      . Stored in browser <code className="font-mono text-slate-700">localStorage</code> unless overridden by <code className="font-mono text-slate-700">VITE_CONTRACT_ADDRESS</code>.
      </p>
      <form onSubmit={handleModalSave} className="mt-4 space-y-3">
      <input
      type="text"
      value={modalAddressInput}
      onChange={(e) => {
        setModalAddressInput(e.target.value);
        setModalError(null);
      }}
      placeholder="0x..."
      className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
      />
      {modalError && <p className="text-xs font-medium text-rose-600">{modalError}</p>}
      <div className="flex items-center justify-end gap-2">
      <button
      type="button"
      onClick={() => setContractModalOpen(false)}
      className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
      >
      Cancel
      </button>
      <button
      type="submit"
      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700"
      >
      Save Address
      </button>
      </div>
      </form>
      </div>
      </div>
    )}
    </div>
  );
}
