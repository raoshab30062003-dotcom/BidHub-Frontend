import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Gavel,
  Clock,
  TrendingUp,
  Trophy,
  Search
} from "lucide-react";
import { getImageUrl } from "../utils/imageUrl";
import { fetchAllMyBids } from "../utils/fetchAllMyBids";

const isCancelledBid = (bid) =>
  bid.is_cancelled === 1 || bid.is_cancelled === true;

// One card per auction: your highest valid bid
// (or your latest bid if all of them were cancelled)
const pickBidPerAuction = (bids) => {
  const byAuction = new Map();

  // Bids arrive newest first, so cards end up ordered by latest activity
  for (const bid of bids) {
    const list = byAuction.get(bid.auction_id) || [];
    list.push(bid);
    byAuction.set(bid.auction_id, list);
  }

  return Array.from(byAuction.values()).map((list) => {
    const valid = list.filter((bid) => !isCancelledBid(bid));

    if (valid.length === 0) return list[0];

    return valid.reduce((best, bid) =>
      Number(bid.bid_amount) > Number(best.bid_amount) ? bid : best
    );
  });
};

const getStatus = (bid) => {
  const myBid = Number(bid.bid_amount || 0);
  const currentBid = Number(bid.current_price || 0);

  if (isCancelledBid(bid) || bid.auction_status === "cancelled") {
    return "Cancelled";
  }

  if (bid.auction_status === "ended") {
    if (bid.winner_id === null || bid.winner_id === undefined) {
      return "Ended";
    }

    return Number(bid.winner_id) === Number(bid.bidder_id) ? "Won" : "Lost";
  }

  if (bid.auction_status === "unsold") return "Ended";

  return myBid >= currentBid ? "Winning" : "Outbid";
};

const getTimeLeft = (bid) => {
  const status = bid.auction_status;

  if (status === "cancelled") return "Cancelled";
  if (status === "ended" || status === "unsold") return "Ended";
  if (status === "scheduled") return "Not started yet";
  if (!bid.end_time) return "Not available";

  const remaining = new Date(bid.end_time) - new Date();

  if (remaining <= 0) return "Ended";

  const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remaining / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((remaining / (1000 * 60)) % 60);

  return days > 0 ? `${days}d ${hours}h` : `${hours}h ${minutes}m`;
};

const badgeClass = (status) => {
  if (status === "Winning" || status === "Won") {
    return "bg-green-500/20 text-green-400";
  }

  if (status === "Outbid" || status === "Lost") {
    return "bg-red-500/20 text-red-400";
  }

  return "bg-gray-500/20 text-gray-400";
};

function MyBids() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [myBids, setMyBids] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch logged-in user's bids
  const loadBids = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const bids = await fetchAllMyBids();

      const cards = pickBidPerAuction(bids).map((bid) => ({
        id: bid.auction_id,
        bidId: bid.bid_id,
        title: bid.auction_title || "Auction",
        image: bid.image_url || "",
        myBid: Number(bid.bid_amount || 0),
        currentBid: Number(bid.current_price || 0),
        timeLeft: getTimeLeft(bid),
        status: getStatus(bid),
        bidType: bid.bid_type,
      }));

      setMyBids(cards);
    } catch (err) {
      console.error("My bids error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load your bids. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBids();
  }, [loadBids]);

  // Search and filtering
  const filteredBids = myBids.filter((bid) => {
    const matchesSearch = bid.title
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || bid.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Summary counts
  const countByStatus = (status) =>
    myBids.filter((bid) => bid.status === status).length;

  // Loading state
  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading your bids...
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="text-white text-center p-10">
        <p className="text-red-400 mb-4">{error}</p>

        <button
          onClick={loadBids}
          className="bg-purple-600 px-5 py-3 rounded-xl"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="text-white">

      {/* Page Heading */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold">
          My Bids
        </h1>

        <p className="text-gray-400 mt-2">
          Track all the auctions you have participated in.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">

        <div className="bg-[#17172a] p-5 rounded-xl">
          <Gavel className="text-purple-400 mb-3" size={24} />

          <p className="text-gray-400 text-sm">
            Total Auctions
          </p>

          <h2 className="text-2xl font-bold mt-1">
            {myBids.length}
          </h2>
        </div>

        <div className="bg-[#17172a] p-5 rounded-xl">
          <TrendingUp className="text-green-400 mb-3" size={24} />

          <p className="text-gray-400 text-sm">
            Winning Now
          </p>

          <h2 className="text-2xl font-bold mt-1">
            {countByStatus("Winning")}
          </h2>
        </div>

        <div className="bg-[#17172a] p-5 rounded-xl">
          <Trophy className="text-yellow-400 mb-3" size={24} />

          <p className="text-gray-400 text-sm">
            Auctions Won
          </p>

          <h2 className="text-2xl font-bold mt-1">
            {countByStatus("Won")}
          </h2>
        </div>

        <div className="bg-[#17172a] p-5 rounded-xl">
          <Clock className="text-red-400 mb-3" size={24} />

          <p className="text-gray-400 text-sm">
            Outbid
          </p>

          <h2 className="text-2xl font-bold mt-1">
            {countByStatus("Outbid")}
          </h2>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">

        <div className="flex items-center gap-3 bg-[#17172a] border border-gray-700 rounded-xl px-4 flex-1">
          <Search size={20} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search your auctions..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent py-3 outline-none text-white"
          />
        </div>

        <div className="flex gap-2 flex-wrap">
          {["All", "Winning", "Won", "Outbid", "Lost"].map((item) => (
            <button
              key={item}
              onClick={() => setFilter(item)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                filter === item
                  ? "bg-purple-600 text-white"
                  : "bg-[#17172a] text-gray-400 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

      </div>

      {/* Bidding Cards */}
      {filteredBids.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {filteredBids.map((bid) => (
            <div
              key={bid.id}
              className="bg-[#17172a] rounded-2xl overflow-hidden border border-gray-800"
            >

              {/* Auction Image */}
              <div className="w-full h-52 bg-[#222238] flex items-center justify-center overflow-hidden">
                {bid.image ? (
                  <img
                    src={getImageUrl(bid.image)}
                    alt={bid.title}
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Gavel
                    size={55}
                    className="text-purple-400"
                  />
                )}
              </div>

              <div className="p-5">

                <div className="flex justify-between items-start gap-3">
                  <h2 className="text-xl font-bold">
                    {bid.title}
                  </h2>

                  <span
                    className={`text-xs px-3 py-1 rounded-full font-semibold shrink-0 ${badgeClass(
                      bid.status
                    )}`}
                  >
                    {bid.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 mt-5">

                  <div>
                    <p className="text-gray-400 text-sm">
                      Your Highest Bid
                    </p>

                    <p className="font-bold mt-1">
                      ₹{bid.myBid.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-sm">
                      {bid.status === "Won" || bid.status === "Lost"
                        ? "Final Price"
                        : "Current Highest Bid"}
                    </p>

                    <p className="font-bold text-green-400 mt-1">
                      ₹{bid.currentBid.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-sm">
                      Time Remaining
                    </p>

                    <p className="font-semibold mt-1">
                      {bid.timeLeft}
                    </p>
                  </div>

                  <div>
                    <p className="text-gray-400 text-sm">
                      Bid Type
                    </p>

                    <p className="font-semibold mt-1 capitalize">
                      {bid.bidType || "Manual"}
                    </p>
                  </div>

                </div>

                {/* Bid Difference */}
                <div className="mt-5">
                  <div className="flex justify-between text-sm mb-2">
                    <span className="text-gray-400">
                      Difference from highest bid
                    </span>

                    <span className="text-yellow-400 font-semibold">
                      ₹{Math.abs(
                        bid.currentBid - bid.myBid
                      ).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="w-full bg-gray-700 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${
                        bid.status === "Winning" || bid.status === "Won"
                          ? "bg-green-500"
                          : "bg-yellow-500"
                      }`}
                      style={{
                        width: `${
                          bid.currentBid > 0
                            ? Math.min(
                                (bid.myBid / bid.currentBid) * 100,
                                100
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <Link
                  to={`/auction/${bid.id}`}
                  className="block text-center bg-purple-600 hover:bg-purple-700 rounded-lg p-3 mt-6 font-semibold transition"
                >
                  View Auction
                </Link>

              </div>
            </div>
          ))}

        </div>
      ) : (
        <div className="bg-[#17172a] border border-gray-800 rounded-2xl p-12 text-center">
          <Search size={40} className="mx-auto text-gray-500" />

          <h2 className="text-xl font-bold mt-4">
            No Bids Found
          </h2>

          <p className="text-gray-400 mt-2">
            Try another search or filter.
          </p>

          <button
            onClick={() => {
              setSearch("");
              setFilter("All");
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

export default MyBids;