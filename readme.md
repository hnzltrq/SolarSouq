# Solar Souq
Built as my submission for the team1 basecamp hackathon held at GIKI over 27th-28th November. Most of the application is AI generated, meant as a proof of concept for a web3 blockchain application.

# The Problem

Across cities like Islamabad, Lahore, Rawalpindi, and Karachi, rooftop solar adoption has surged as households look for relief from steep peak-hour electricity tariffs and frequent grid instability. Yet the current energy model leaves prosumers and neighbors disconnected: homeowners generating surplus midday solar power receive low buyback credits from regional distribution companies (DISCOs), while neighbors a few streets away pay peak utility rates during afternoon and evening air-conditioning surges. Meanwhile, pushing power up to high-voltage feeders and back down wastes roughly 14% of generated energy in transmission and distribution losses.
Our Solution: **Solar Souk**.

# Solar Souk

Solar Souk turns local residential blocks into self-sustaining peer-to-peer microgrids on the Avalanche C-Chain (Fuji Testnet). Instead of letting excess solar energy go under-compensated, homeowners register their rooftop inverter capacity on-chain, model their real-time generation against household AC demand, and list surplus kilowatt-hours (kWh) directly for neighbors in their sector to purchase with atomic AVAX settlement.
Key Features & User Flow

1. Energy Production & Home Status: Includes an interactive Pakistan Solar Simulator tailored for 5 kW, 10 kW, and 15 kW residential inverters across real-world scenarios—Peak Sunny Noon, Monsoon Cloud Cover, and Evening AC Peak—alongside live on-chain grid KPIs and rooftop meter registration.

2. Peer-to-Peer Sell & Buy Marketplace: Prosumers can publish surplus energy blocks in one click from the simulator or set custom kWh quantities and per-unit AVAX pricing. Neighbors browse active sector listings, select exact kWh amounts, and execute trustless, atomic purchases where AVAX transfers directly from buyer to seller.

3. Verifiable Settlement Ledger: Every completed trade is recorded immutably on Avalanche Fuji with live transaction status feedback (Confirming → Finalizing → Settled) and direct links to Snowtrace Testnet for full auditability.

# Impact

By keeping clean rooftop power inside the neighborhood where it is generated, Solar Souk rewards solar homeowners fairly, lowers electricity expenses for local families during peak demand, and reduces strain and transmission losses across Pakistan's urban distribution grids.


# How Solar Souq Works

Solar Souk is engineered as a non-custodial, full-stack Web3 application running directly on the Avalanche Fuji C-Chain (Chain ID: 43113), combining an on-chain settlement smart contract with a real-time Pakistani residential solar telemetry engine.

# Smart Contract and On-Chain Settlement (SolarSouk.sol)

**Prosumer & Grid State**: Written in Solidity and compiled/deployed via Remix IDE to Avalanche Fuji, the contract tracks registered residential meters (registerHouse), active energy offers (createListing, cancelListing), and neighborhood-wide energy statistics (getGridStats).

**Atomic P2P Trades (buyEnergy)**: When a neighbor purchases kilowatt-hours (kWh) from an active listing, the payable contract function verifies remaining capacity, validates the exact AVAX payment (kwhToBuy * pricePerKwhWei), updates seller/buyer energy balances, transfers AVAX directly to the seller, and emits an EnergyTraded event in a single atomic transaction.

# Pakistan Solar Telemetry Simulator

**Physics-Informed Generation & Load Modeling**: Built a custom mathematical model (pakistanSolarModel.ts) tailored for 5 kW, 10 kW, and 15 kW residential inverters across Pakistani urban sectors (such as Islamabad, Rawalpindi, Lahore, Karachi, and Peshawar).

**Real-World Scenario Curves**: Renders a 24-hour interactive SVG generation-vs-load curve accounting for Pakistani ambient thermal derating (~88% peak inverter efficiency) and split air-conditioning demand spikes across three presets: 12:30 PM Peak Sunny Noon, 03:30 PM Monsoon Cloud Cover, and 08:00 PM Evening AC Peak. When the curve detects a net energy surplus, a one-click action pre-fills the on-chain listing form with the exportable kWh block.

# Frontend and Wallet Integration

**Type-Safe EVM Layer**: Uses viem (createPublicClient with dual RPC fallback transports and createWalletClient over EIP-1193 window.ethereum) for reading contract structs, decoding EnergyTraded receipt logs, and tracking live transaction stages (Confirming → Finalizing → Settled) with direct links to Snowtrace Testnet.

**Cross-Browser Wallet and Contract UX**: Supports automatic account/chain listeners (accountsChanged, chainChanged) across Core Wallet and MetaMask, one-click Fuji network addition (wallet_addEthereumChain), and flexible contract resolution (VITE_CONTRACT_ADDRESS environment variable or browser localStorage override).




# Demo Hosting and Demo Video

A live demo is hosted here (no garuntees the demo is still up into the future) https://solar-souq-qd1l.vercel.app/
Here is a demo video: https://youtu.be/Y0ZCGYyZ7Ps
