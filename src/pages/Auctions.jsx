import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

import { Search, SlidersHorizontal, Gavel } from "lucide-react";
import AuctionCard from "../components/AuctionCard";

const STATUS_TABS = [
  { label: "Live", value: "live" },
  { label: "Upcoming", value: "scheduled" },
  { label: "Ended", value: "ended" },
  { label: "All", value: "all" },
];

// "Ended" also includes auctions that finished without bids
const matchesStatus = (auction, tab) => {
  if (tab === "all") return true;

  if (tab === "ended") {
    return auction.status === "ended" || auction.status === "unsold";
  }

  return auction.status === tab;
};

const formatDuration = (ms) => {
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  if (minutes > 0) return `${minutes}m`;

  return "Less than a minute";
};

const getTimeLeft = (auction) => {
  const now = Date.now();
  const start = new Date(auction.start_time).getTime();
  const end = new Date(auction.end_time).getTime();

  if (auction.status === "scheduled") {
    return start > now
      ? `Starts in ${formatDuration(start - now)}`
      : "Starting soon";
  }

  if (auction.status === "live") {
    return end > now ? formatDuration(end - now) : "Ending now";
  }

  return "Ended";
};

function Auctions() {
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("all");
  const [statusTab, setStatusTab] = useState("live");
  const [categories, setCategories] = useState([]);
  const [auctions, setAuctions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch auctions from backend (silent = background refresh)
  const fetchAuctions = useCallback(async (silent = false) => {
    try {
      const response = await api.get("/auctions");

      const auctionData = response.data.data || [];

      // Convert backend data into frontend format
      const formattedAuctions = auctionData.map((auction) => ({
        ...auction,
        currentBid: Number(auction.current_price),
        startingPrice: Number(auction.starting_price),
        timeLeft: getTimeLeft(auction),
        totalBids: Number(auction.total_bids) || 0,
        category: auction.category_name ?? "Uncategorized",
        image: auction.image_url || "",
      }));

      setAuctions(formattedAuctions);
      setError("");
    } catch (err) {
      console.error("Auction fetching error:", err);

      // A failed background refresh keeps showing the old list
      if (!silent) {
        setError("Failed to load auctions. Please try again.");
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  // Load now, then refresh every 30 seconds (prices, times and statuses)
  useEffect(() => {
    fetchAuctions();

    const timer = setInterval(() => fetchAuctions(true), 30000);

    return () => clearInterval(timer);
  }, [fetchAuctions]);

  // Load the category buttons from the database
  useEffect(() => {
    api
      .get("/categories")
      .then((res) => setCategories(res.data.data || []))
      .catch((err) => console.error("Categories error:", err));
  }, []);

  // Search, category and status filtering
  const filteredAuctions = auctions.filter((auction) => {
    const matchesSearch = auction.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      categoryId === "all" ||
      Number(auction.category_id) === categoryId;

    return (
      matchesSearch &&
      matchesCategory &&
      matchesStatus(auction, statusTab)
    );
  });

  const countForTab = (tab) =>
    auctions.filter((auction) => matchesStatus(auction, tab)).length;

  // Loading state
  if (loading) {
    return (
      <div className="p-6 text-center text-white">
        Loading auctions...
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-500 mb-4">{error}</p>

        <button
          onClick={() => {
            setLoading(true);
            setError("");
            fetchAuctions();
          }}
          className="bg-purple-600 px-5 py-3 rounded-xl text-white"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="text-white">

      {/* Page Heading */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">

        <div>
          <h1 className="text-3xl font-bold">
            Explore Auctions
          </h1>

          <p className="text-gray-400 mt-2">
            Discover amazing products and place your bids.
          </p>
        </div>

        <div className="bg-purple-900/30 text-purple-400 px-4 py-3 rounded-xl text-sm">
          <Gavel size={18} className="inline mr-2" />
          {countForTab("live")} Live Auctions
        </div>

      </div>

      {/* Search Bar */}
      <div className="mt-8 bg-[#151526] border border-white/10 rounded-xl p-3 flex items-center gap-3">

        <Search className="text-gray-400" size={22} />

        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="bg-transparent outline-none text-white w-full placeholder:text-gray-500"
        />

      </div>

      {/* Status Tabs */}
      <div className="mt-7 flex flex-wrap gap-3">

        {STATUS_TABS.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setStatusTab(tab.value)}
            className={`px-5 py-3 rounded-xl text-sm font-semibold transition ${
              statusTab === tab.value
                ? "bg-purple-600 text-white"
                : "bg-[#151526] border border-white/10 text-gray-300 hover:border-purple-500"
            }`}
          >
            {tab.label} ({countForTab(tab.value)})
          </button>
        ))}

      </div>

      {/* Categories */}
      <div className="mt-7">

        <div className="flex items-center gap-2 mb-4 text-gray-400">
          <SlidersHorizontal size={18} />
          Categories
        </div>

        <div className="flex flex-wrap gap-3">

          <button
            onClick={() => setCategoryId("all")}
            className={`px-5 py-3 rounded-xl text-sm font-semibold transition ${
              categoryId === "all"
                ? "bg-purple-600 text-white"
                : "bg-[#151526] border border-white/10 text-gray-300 hover:border-purple-500"
            }`}
          >
            All
          </button>

          {categories.map((item) => (
            <button
              key={item.id}
              onClick={() => setCategoryId(item.id)}
              className={`px-5 py-3 rounded-xl text-sm font-semibold transition ${
                categoryId === item.id
                  ? "bg-purple-600 text-white"
                  : "bg-[#151526] border border-white/10 text-gray-300 hover:border-purple-500"
              }`}
            >
              {item.name}
            </button>
          ))}

        </div>

      </div>

      {/* Auction Count */}
      <div className="mt-9 mb-5 flex justify-between items-center">

        <h2 className="text-xl font-bold">
          Available Auctions
        </h2>

        <p className="text-gray-400 text-sm">
          {filteredAuctions.length} Results
        </p>

      </div>

      {/* Auction Cards */}
      {filteredAuctions.length > 0 ? (

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">

          {filteredAuctions.map((auction) => (
            <AuctionCard
              key={auction.id}
              auction={auction}
            />
          ))}

        </div>

      ) : (

        <div className="bg-[#151526] border border-white/10 rounded-2xl p-12 text-center">

          <Search size={40} className="mx-auto text-gray-500" />

          <h2 className="text-xl font-bold mt-4">
            No Auctions Found
          </h2>

          <p className="text-gray-400 mt-2">
            Try another search, category or status.
          </p>

          <button
            onClick={() => {
              setSearch("");
              setCategoryId("all");
              setStatusTab("all");
            }}
            className="mt-5 bg-purple-600 px-5 py-3 rounded-xl"
          >
            Clear Filters
          </button>

        </div>

      )}

    </div>
  );
}

export default Auctions;