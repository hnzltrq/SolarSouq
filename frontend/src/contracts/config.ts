import {
  createPublicClient,
  createWalletClient,
  custom,
  defineChain,
  fallback,
  getAddress,
  http,
  isAddress,
  type Address,
  type EIP1193Provider,
} from "viem";

export const FUJI_CHAIN_ID = 43113;
export const FUJI_CHAIN_ID_HEX = "0xa869";
export const PRIMARY_FUJI_RPC = "https://api.avax-test.network/ext/bc/C/rpc";
export const FALLBACK_FUJI_RPC = "https://avalanche-fuji-c-chain-rpc.publicnode.com";
export const SNOWTRACE_BASE_URL = "https://testnet.snowtrace.io";
export const SNOWSCAN_BASE_URL = "https://testnet.snowscan.xyz";
export const FUJI_FAUCET_URL = "https://build.avax.network/console/primary-network/faucet";
export const REMIX_IDE_URL = "https://remix.ethereum.org/";
export const LOCAL_STORAGE_CONTRACT_KEY = "SOLAR_SOUK_CONTRACT_ADDRESS";

export const avalancheFujiChain = defineChain({
  id: FUJI_CHAIN_ID,
  name: "Avalanche Fuji C-Chain",
  nativeCurrency: {
    name: "Avalanche",
    symbol: "AVAX",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [PRIMARY_FUJI_RPC, FALLBACK_FUJI_RPC],
    },
  },
  blockExplorers: {
    default: {
      name: "Snowtrace Testnet",
      url: SNOWTRACE_BASE_URL,
    },
  },
  testnet: true,
});

export const publicClient = createPublicClient({
  chain: avalancheFujiChain,
  transport: fallback([http(PRIMARY_FUJI_RPC), http(FALLBACK_FUJI_RPC)]),
});

declare global {
  interface Window {
    ethereum?: EIP1193Provider & {
      on?: (event: string, handler: (...args: unknown[]) => void) => void;
      removeListener?: (event: string, handler: (...args: unknown[]) => void) => void;
    };
  }
}

export function getWalletClient() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("No EVM wallet detected. Please install Core Wallet or MetaMask.");
  }
  return createWalletClient({
    chain: avalancheFujiChain,
    transport: custom(window.ethereum),
  });
}

export interface ContractResolution {
  address: Address | null;
  source: "env" | "localStorage" | "none";
}

export function resolveContractAddress(): ContractResolution {
  const envRaw =
    typeof import.meta.env.VITE_CONTRACT_ADDRESS === "string"
      ? import.meta.env.VITE_CONTRACT_ADDRESS.trim()
      : "";

  if (envRaw && isAddress(envRaw)) {
    return {
      address: getAddress(envRaw),
      source: "env",
    };
  }

  if (typeof window !== "undefined") {
    const storedRaw = window.localStorage.getItem(LOCAL_STORAGE_CONTRACT_KEY)?.trim() ?? "";
    if (storedRaw && isAddress(storedRaw)) {
      return {
        address: getAddress(storedRaw),
        source: "localStorage",
      };
    }
  }

  return {
    address: null,
    source: "none",
  };
}

export function saveLocalContractAddress(rawAddress: string): Address | null {
  const trimmed = rawAddress.trim();
  if (!isAddress(trimmed)) {
    return null;
  }
  const checksummed = getAddress(trimmed);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LOCAL_STORAGE_CONTRACT_KEY, checksummed);
  }
  return checksummed;
}

export function clearLocalContractAddress(): void {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(LOCAL_STORAGE_CONTRACT_KEY);
  }
}

export function formatShortAddress(addr: string): string {
  if (!addr || addr.length < 10) return addr;
  return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
}

export function snowtraceTxUrl(txHash: string): string {
  return `${SNOWTRACE_BASE_URL}/tx/${txHash}`;
}

export function snowtraceAddressUrl(address: string): string {
  return `${SNOWTRACE_BASE_URL}/address/${address}`;
}
