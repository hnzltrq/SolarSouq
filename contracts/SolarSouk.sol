// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title SolarSouk
 * @notice Decentralized peer-to-peer neighborhood solar energy marketplace on Avalanche Fuji.
 * @dev Self-contained contract with zero external imports for seamless Hardhat and Remix IDE compilation.
 */
contract SolarSouk {
    struct House {
        address owner;
        string name;
        string sector;
        uint256 capacityKw;
        uint256 energyCreditsKwh;
        uint256 totalSoldKwh;
        uint256 totalEarnedWei;
        bool isRegistered;
    }

    struct Listing {
        uint256 id;
        address seller;
        string sellerName;
        string sector;
        uint256 totalKwh;
        uint256 remainingKwh;
        uint256 pricePerKwhWei;
        uint256 createdAt;
        bool active;
    }

    struct Trade {
        uint256 id;
        uint256 listingId;
        address seller;
        address buyer;
        uint256 kwhAmount;
        uint256 totalPaidWei;
        uint256 timestamp;
    }

    // Minimal internal reentrancy guard
    uint256 private _lockStatus = 1;

    modifier nonReentrant() {
        require(_lockStatus == 1, "ReentrancyGuard: reentrant call");
        _lockStatus = 2;
        _;
        _lockStatus = 1;
    }

    mapping(address => House) public houses;
    Listing[] public listings;
    Trade[] public trades;

    uint256 public totalRegisteredHouses;
    uint256 public totalTradedKwh;
    uint256 public totalVolumeWei;

    event HouseRegistered(
        address indexed owner,
        string name,
        string sector,
        uint256 capacityKw
    );
    event EnergyListed(
        uint256 indexed listingId,
        address indexed seller,
        uint256 kwhAmount,
        uint256 pricePerKwhWei
    );
    event ListingCancelled(
        uint256 indexed listingId,
        address indexed seller
    );
    event EnergyTraded(
        uint256 indexed tradeId,
        uint256 indexed listingId,
        address indexed seller,
        address buyer,
        uint256 kwhAmount,
        uint256 totalPaidWei
    );

    /**
     * @notice Register a residential solar prosumer/consumer house on the neighborhood microgrid.
     */
    function registerHouse(
        string calldata _name,
        string calldata _sector,
        uint256 _capacityKw
    ) external {
        require(bytes(_name).length > 0, "House name required");
        require(bytes(_sector).length > 0, "Sector required");
        require(_capacityKw > 0, "Capacity must be > 0");
        require(!houses[msg.sender].isRegistered, "House already registered");

        houses[msg.sender] = House({
            owner: msg.sender,
            name: _name,
            sector: _sector,
            capacityKw: _capacityKw,
            energyCreditsKwh: 0,
            totalSoldKwh: 0,
            totalEarnedWei: 0,
            isRegistered: true
        });

        totalRegisteredHouses += 1;

        emit HouseRegistered(msg.sender, _name, _sector, _capacityKw);
    }

    /**
     * @notice Create a new surplus solar energy listing for neighbors to purchase.
     */
    function createListing(
        uint256 _kwhAmount,
        uint256 _pricePerKwhWei
    ) external {
        require(houses[msg.sender].isRegistered, "House must be registered");
        require(_kwhAmount > 0, "kWh amount must be > 0");
        require(_pricePerKwhWei > 0, "Price per kWh must be > 0");

        House storage sellerHouse = houses[msg.sender];
        uint256 listingId = listings.length;

        listings.push(
            Listing({
                id: listingId,
                seller: msg.sender,
                sellerName: sellerHouse.name,
                sector: sellerHouse.sector,
                totalKwh: _kwhAmount,
                remainingKwh: _kwhAmount,
                pricePerKwhWei: _pricePerKwhWei,
                createdAt: block.timestamp,
                active: true
            })
        );

        emit EnergyListed(listingId, msg.sender, _kwhAmount, _pricePerKwhWei);
    }

    /**
     * @notice Cancel an active solar energy listing owned by the caller.
     */
    function cancelListing(uint256 _listingId) external {
        require(_listingId < listings.length, "Listing does not exist");
        Listing storage listing = listings[_listingId];
        require(listing.active, "Listing is not active");
        require(listing.seller == msg.sender, "Only seller can cancel");

        listing.active = false;
        listing.remainingKwh = 0;

        emit ListingCancelled(_listingId, msg.sender);
    }

    /**
     * @notice Buy solar energy kWh credits from an active neighbor listing using AVAX.
     */
    function buyEnergy(
        uint256 _listingId,
        uint256 _kwhToBuy
    ) external payable nonReentrant {
        require(_listingId < listings.length, "Listing does not exist");
        Listing storage listing = listings[_listingId];
        require(listing.active, "Listing is not active");
        require(_kwhToBuy > 0, "kWh to buy must be > 0");
        require(_kwhToBuy <= listing.remainingKwh, "Exceeds remaining kWh");
        require(msg.sender != listing.seller, "Cannot buy own listing");

        uint256 expectedCost = _kwhToBuy * listing.pricePerKwhWei;
        require(msg.value == expectedCost, "Incorrect AVAX payment");

        // Checks-Effects-Interactions: update state before external AVAX transfer
        listing.remainingKwh -= _kwhToBuy;
        if (listing.remainingKwh == 0) {
            listing.active = false;
        }

        houses[msg.sender].energyCreditsKwh += _kwhToBuy;
        houses[listing.seller].totalSoldKwh += _kwhToBuy;
        houses[listing.seller].totalEarnedWei += msg.value;

        totalTradedKwh += _kwhToBuy;
        totalVolumeWei += msg.value;

        uint256 tradeId = trades.length;
        trades.push(
            Trade({
                id: tradeId,
                listingId: _listingId,
                seller: listing.seller,
                buyer: msg.sender,
                kwhAmount: _kwhToBuy,
                totalPaidWei: msg.value,
                timestamp: block.timestamp
            })
        );

        (bool ok, ) = payable(listing.seller).call{value: msg.value}("");
        require(ok, "AVAX transfer failed");

        emit EnergyTraded(
            tradeId,
            _listingId,
            listing.seller,
            msg.sender,
            _kwhToBuy,
            msg.value
        );
    }

    /**
     * @notice Return all listings (safe when empty).
     */
    function getAllListings() external view returns (Listing[] memory) {
        return listings;
    }

    /**
     * @notice Return up to `_limit` newest trades, ordered most-recent first (safe when empty).
     */
    function getRecentTrades(
        uint256 _limit
    ) external view returns (Trade[] memory) {
        uint256 total = trades.length;
        if (total == 0 || _limit == 0) {
            return new Trade[](0);
        }

        uint256 count = _limit < total ? _limit : total;
        Trade[] memory recent = new Trade[](count);

        for (uint256 i = 0; i < count; i++) {
            recent[i] = trades[total - 1 - i];
        }

        return recent;
    }

    /**
     * @notice Return registered house profile for an address.
     */
    function getHouse(address _owner) external view returns (House memory) {
        return houses[_owner];
    }

    /**
     * @notice Return aggregate neighborhood microgrid statistics (safe when empty).
     */
    function getGridStats()
        external
        view
        returns (
            uint256 totalHouses,
            uint256 activeListingsCount,
            uint256 totalAvailableKwh,
            uint256 totalTradedKwhOut,
            uint256 totalVolumeWeiOut
        )
    {
        totalHouses = totalRegisteredHouses;
        totalTradedKwhOut = totalTradedKwh;
        totalVolumeWeiOut = totalVolumeWei;

        uint256 len = listings.length;
        for (uint256 i = 0; i < len; i++) {
            if (listings[i].active) {
                activeListingsCount += 1;
                totalAvailableKwh += listings[i].remainingKwh;
            }
        }
    }
}
