const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SolarSouk", function () {
  async function deployFixture() {
    const [seller, buyer, thirdParty] = await ethers.getSigners();
    const SolarSouk = await ethers.getContractFactory("SolarSouk");
    const solarSouk = await SolarSouk.deploy();
    await solarSouk.waitForDeployment();
    return { solarSouk, seller, buyer, thirdParty };
  }

  describe("Empty State View Safety", function () {
    it("returns empty arrays and zero stats before any registrations or trades", async function () {
      const { solarSouk, seller } = await deployFixture();

      expect(await solarSouk.getAllListings()).to.deep.equal([]);
      expect(await solarSouk.getRecentTrades(10)).to.deep.equal([]);
      expect(await solarSouk.getRecentTrades(0)).to.deep.equal([]);

      const house = await solarSouk.getHouse(seller.address);
      expect(house.isRegistered).to.equal(false);
      expect(house.capacityKw).to.equal(0n);

      const stats = await solarSouk.getGridStats();
      expect(stats.totalHouses).to.equal(0n);
      expect(stats.activeListingsCount).to.equal(0n);
      expect(stats.totalAvailableKwh).to.equal(0n);
      expect(stats.totalTradedKwhOut).to.equal(0n);
      expect(stats.totalVolumeWeiOut).to.equal(0n);
    });
  });

  describe("House Registration", function () {
    it("registers a residential solar prosumer and emits HouseRegistered", async function () {
      const { solarSouk, seller } = await deployFixture();

      await expect(
        solarSouk.connect(seller).registerHouse("Khan Solar Villa", "F-10 Markaz, Islamabad", 10)
      )
        .to.emit(solarSouk, "HouseRegistered")
        .withArgs(seller.address, "Khan Solar Villa", "F-10 Markaz, Islamabad", 10n);

      const house = await solarSouk.getHouse(seller.address);
      expect(house.owner).to.equal(seller.address);
      expect(house.name).to.equal("Khan Solar Villa");
      expect(house.sector).to.equal("F-10 Markaz, Islamabad");
      expect(house.capacityKw).to.equal(10n);
      expect(house.isRegistered).to.equal(true);
      expect(await solarSouk.totalRegisteredHouses()).to.equal(1n);
    });

    it("reverts on duplicate registration or invalid input", async function () {
      const { solarSouk, seller } = await deployFixture();

      await expect(
        solarSouk.connect(seller).registerHouse("", "F-10 Markaz, Islamabad", 10)
      ).to.be.revertedWith("House name required");

      await expect(
        solarSouk.connect(seller).registerHouse("Khan Villa", "", 10)
      ).to.be.revertedWith("Sector required");

      await expect(
        solarSouk.connect(seller).registerHouse("Khan Villa", "F-10 Markaz, Islamabad", 0)
      ).to.be.revertedWith("Capacity must be > 0");

      await solarSouk.connect(seller).registerHouse("Khan Villa", "F-10 Markaz, Islamabad", 10);

      await expect(
        solarSouk.connect(seller).registerHouse("Duplicate Villa", "DHA Phase 5, Lahore", 15)
      ).to.be.revertedWith("House already registered");
    });
  });

  describe("Energy Listing & Cancellation", function () {
    it("allows registered house to create and cancel a listing", async function () {
      const { solarSouk, seller, buyer } = await deployFixture();
      const pricePerKwh = ethers.parseEther("0.001");

      await expect(
        solarSouk.connect(seller).createListing(25, pricePerKwh)
      ).to.be.revertedWith("House must be registered");

      await solarSouk.connect(seller).registerHouse("Al-Noor Residence", "Bahria Town Phase 7, Rawalpindi", 15);

      await expect(solarSouk.connect(seller).createListing(0, pricePerKwh)).to.be.revertedWith(
        "kWh amount must be > 0"
      );
      await expect(solarSouk.connect(seller).createListing(25, 0)).to.be.revertedWith(
        "Price per kWh must be > 0"
      );

      await expect(solarSouk.connect(seller).createListing(25, pricePerKwh))
        .to.emit(solarSouk, "EnergyListed")
        .withArgs(0n, seller.address, 25n, pricePerKwh);

      let stats = await solarSouk.getGridStats();
      expect(stats.activeListingsCount).to.equal(1n);
      expect(stats.totalAvailableKwh).to.equal(25n);

      await expect(solarSouk.connect(buyer).cancelListing(0)).to.be.revertedWith(
        "Only seller can cancel"
      );

      await expect(solarSouk.connect(seller).cancelListing(0))
        .to.emit(solarSouk, "ListingCancelled")
        .withArgs(0n, seller.address);

      await expect(solarSouk.connect(seller).cancelListing(0)).to.be.revertedWith(
        "Listing is not active"
      );

      stats = await solarSouk.getGridStats();
      expect(stats.activeListingsCount).to.equal(0n);
      expect(stats.totalAvailableKwh).to.equal(0n);
    });
  });

  describe("Peer-to-Peer Energy Buying & Settlement", function () {
    it("supports partial buy, full buy, and exact AVAX payout to seller", async function () {
      const { solarSouk, seller, buyer, thirdParty } = await deployFixture();
      const pricePerKwh = ethers.parseEther("0.002");

      await solarSouk.connect(seller).registerHouse("Raza Rooftop", "DHA Phase 6, Lahore", 10);
      await solarSouk.connect(buyer).registerHouse("Siddiqui Home", "DHA Phase 6, Lahore", 5);
      await solarSouk.connect(seller).createListing(10, pricePerKwh);

      // Partial buy of 4 kWh
      const partialCost = pricePerKwh * 4n;
      const buyTx1 = solarSouk.connect(buyer).buyEnergy(0, 4, { value: partialCost });
      await expect(buyTx1).to.changeEtherBalances([buyer, seller], [-partialCost, partialCost]);
      await expect(buyTx1)
        .to.emit(solarSouk, "EnergyTraded")
        .withArgs(0n, 0n, seller.address, buyer.address, 4n, partialCost);

      let listings = await solarSouk.getAllListings();
      expect(listings[0].remainingKwh).to.equal(6n);
      expect(listings[0].active).to.equal(true);

      // Full buy of remaining 6 kWh by thirdParty
      const fullCost = pricePerKwh * 6n;
      const buyTx2 = solarSouk.connect(thirdParty).buyEnergy(0, 6, { value: fullCost });
      await expect(buyTx2).to.changeEtherBalances([thirdParty, seller], [-fullCost, fullCost]);
      await expect(buyTx2)
        .to.emit(solarSouk, "EnergyTraded")
        .withArgs(1n, 0n, seller.address, thirdParty.address, 6n, fullCost);

      listings = await solarSouk.getAllListings();
      expect(listings[0].remainingKwh).to.equal(0n);
      expect(listings[0].active).to.equal(false);

      const sellerHouse = await solarSouk.getHouse(seller.address);
      expect(sellerHouse.totalSoldKwh).to.equal(10n);
      expect(sellerHouse.totalEarnedWei).to.equal(partialCost + fullCost);

      const buyerHouse = await solarSouk.getHouse(buyer.address);
      expect(buyerHouse.energyCreditsKwh).to.equal(4n);

      const stats = await solarSouk.getGridStats();
      expect(stats.totalHouses).to.equal(2n);
      expect(stats.activeListingsCount).to.equal(0n);
      expect(stats.totalAvailableKwh).to.equal(0n);
      expect(stats.totalTradedKwhOut).to.equal(10n);
      expect(stats.totalVolumeWeiOut).to.equal(partialCost + fullCost);

      // Recent trades ordered newest first
      const recentOne = await solarSouk.getRecentTrades(1);
      expect(recentOne.length).to.equal(1);
      expect(recentOne[0].id).to.equal(1n);
      expect(recentOne[0].buyer).to.equal(thirdParty.address);

      const recentAll = await solarSouk.getRecentTrades(20);
      expect(recentAll.length).to.equal(2);
      expect(recentAll[0].id).to.equal(1n);
      expect(recentAll[1].id).to.equal(0n);
    });

    it("reverts on double-spend, self-buy, cancelled listing, and incorrect AVAX payment", async function () {
      const { solarSouk, seller, buyer } = await deployFixture();
      const pricePerKwh = ethers.parseEther("0.001");

      await solarSouk.connect(seller).registerHouse("Malik House", "Gulberg III, Lahore", 15);
      await solarSouk.connect(seller).createListing(5, pricePerKwh);

      // Self-buy revert
      await expect(
        solarSouk.connect(seller).buyEnergy(0, 1, { value: pricePerKwh })
      ).to.be.revertedWith("Cannot buy own listing");

      // Incorrect payment revert (underpay & overpay)
      await expect(
        solarSouk.connect(buyer).buyEnergy(0, 2, { value: pricePerKwh })
      ).to.be.revertedWith("Incorrect AVAX payment");

      await expect(
        solarSouk.connect(buyer).buyEnergy(0, 2, { value: pricePerKwh * 3n })
      ).to.be.revertedWith("Incorrect AVAX payment");

      // Exceeding remaining kWh revert
      await expect(
        solarSouk.connect(buyer).buyEnergy(0, 6, { value: pricePerKwh * 6n })
      ).to.be.revertedWith("Exceeds remaining kWh");

      // Legitimate full purchase
      await solarSouk.connect(buyer).buyEnergy(0, 5, { value: pricePerKwh * 5n });

      // Double-spend attempt on depleted listing
      await expect(
        solarSouk.connect(buyer).buyEnergy(0, 1, { value: pricePerKwh })
      ).to.be.revertedWith("Listing is not active");

      // Cancelled listing purchase revert
      await solarSouk.connect(seller).createListing(4, pricePerKwh);
      await solarSouk.connect(seller).cancelListing(1);
      await expect(
        solarSouk.connect(buyer).buyEnergy(1, 2, { value: pricePerKwh * 2n })
      ).to.be.revertedWith("Listing is not active");
    });
  });
});
