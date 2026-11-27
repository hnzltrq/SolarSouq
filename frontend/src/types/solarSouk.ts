import type { Address } from "viem";

export interface HouseProfile {
  owner: Address;
  name: string;
  sector: string;
  capacityKw: bigint;
  energyCreditsKwh: bigint;
  totalSoldKwh: bigint;
  totalEarnedWei: bigint;
  isRegistered: boolean;
}

export interface EnergyListing {
  id: bigint;
  seller: Address;
  sellerName: string;
  sector: string;
  totalKwh: bigint;
  remainingKwh: bigint;
  pricePerKwhWei: bigint;
  createdAt: bigint;
  active: boolean;
}

export interface EnergyTrade {
  id: bigint;
  listingId: bigint;
  seller: Address;
  buyer: Address;
  kwhAmount: bigint;
  totalPaidWei: bigint;
  timestamp: bigint;
}

export interface GridStats {
  totalHouses: bigint;
  activeListingsCount: bigint;
  totalAvailableKwh: bigint;
  totalTradedKwh: bigint;
  totalVolumeWei: bigint;
}

export type TxStage = "idle" | "confirming" | "finalizing" | "settled" | "error";

export interface TxFeedback {
  stage: TxStage;
  message: string;
  txHash?: `0x${string}`;
  targetId?: string;
}
