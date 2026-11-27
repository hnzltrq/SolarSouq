const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) {
    throw new Error("No deployer account configured. Set PRIVATE_KEY in .env or deploy via Remix IDE.");
  }

  console.log("Deploying SolarSouk with account:", deployer.address);
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "AVAX");

  const SolarSouk = await hre.ethers.getContractFactory("SolarSouk");
  const solarSouk = await SolarSouk.deploy();
  await solarSouk.waitForDeployment();

  const contractAddress = await solarSouk.getAddress();
  console.log("SolarSouk deployed to:", contractAddress);
  console.log("Snowtrace URL:", `https://testnet.snowtrace.io/address/${contractAddress}`);
  console.log("\nNext step: Set VITE_CONTRACT_ADDRESS=" + contractAddress + " in frontend/.env or Vercel Environment Variables.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
