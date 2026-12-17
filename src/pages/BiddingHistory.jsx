import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Clock, Gavel, TrendingUp, Search } from "lucide-react";
import { fetchAllMyBids } from "../utils/fetchAllMyBids";

const isCancelledBid = (bid) =>
  bid.is_cancelled === 1 || bid.is_cancelled === true;

// Status of one individual bid
const getBidStatus = (bid) => {
  const amount = Number(bid.bid_amount || 0);
  const currentPrice = Number(bid.current_price || 0);

  if (isCancelledBid(bid) || bid.auction_status === "cancelled") {
    return "Cancelled";
  }

  if (bid.auction_status === "ended") {
    if (bid.winner_id === null || bid.winner_id === undefined) {
      return "Ended";
    }

    if (Number(bid.winner_id) !== Number(bid.bidder_id)) return "Lost";

    // You won: only your top bid is the winning one
    return amount >= currentPrice ? "Won" : "Outbid";
  }

  if (bid.auction_status === "unsold") return "Ended";

  return amount >= currentPrice ? "Winning" : "Outbid";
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

function BiddingHistory() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [biddingHistory, setBiddingHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch all bidding activities
  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const bids = await fetchAllMyBids();

      const formattedHistory = bids.map((bid) => {
        // Format date and time
        const bidDate = new Date(bid.bid_time);
        const validDate = !isNaN(bidDate.getTime());

        return {
          id: bid.bid_id,
          auctionId: bid.auction_id,
          product: bid.auction_title || "Auction",
          amount: Number(bid.bid_amount || 0),
          date: validDate
            ? bidDate.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              })
            : "Not available",
          time: validDate
            ? bidDate.toLocaleTimeString("en-IN", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })
            : "Not available",
          status: getBidStatus(bid),
          bidType: bid.bid_type,
        };
      });

      setBiddingHistory(formattedHistory);
    } catch (err) {
      console.error("Bidding history error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load bidding history."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  // Search and filtering
  const filteredHistory = biddingHistory.filter((bid) => {
    const matchesSearch = bid.product
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || bid.status === filter;

    return matchesSearch && matchesFilter;
  });

  // Summary calculations (cancelled bids are not counted)
  const totalAmount = biddingHistory
    .filter((bid) => bid.status !== "Cancelled")
    .reduce((total, bid) => total + bid.amount, 0);

  const winningBids = biddingHistory.filter(
    (bid) => bid.status === "Winning" || bid.status === "Won"
  ).length;

  // Loading state
  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading bidding history...
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="text-white text-center p-10">
        <p className="text-red-400 mb-4">{error}</p>

        <button
          onClick={loadHistory}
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
          Bidding History
        </h1>

        <p className="text-gray-400 mt-2">
          Track all your previous bidding activities.
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">

        <div className="bg-[#17172a] p-5 rounded-xl">
          <Gavel size={24} className="text-purple-400 mb-3" />

          <p className="text-gray-400 text-sm">
            Total Bids
          </p>

          <h2 className="text-2xl font-bold mt-1">
            {biddingHistory.length}
          </h2>
        </div>

        <div className="bg-[#17172a] p-5 rounded-xl">
          <TrendingUp size={24} className="text-green-400 mb-3" />

          <p className="text-gray-400 text-sm">
            Winning / Won Bids
          </p>

          <h2 className="text-2xl font-bold mt-1">
            {winningBids}
          </h2>
        </div>

        <div className="bg-[#17172a] p-5 rounded-xl">
          <Clock size={24} className="text-yellow-400 mb-3" />

          <p className="text-gray-400 text-sm">
            Total Bid Amount
          </p>

          <h2 className="text-2xl font-bold mt-1">
            ₹{totalAmount.toLocaleString("en-IN")}
          </h2>
        </div>

      </div>

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">

        <div className="flex items-center gap-3 bg-[#17172a] border border-gray-700 rounded-xl px-4 flex-1">
          <Search size={20} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search products..."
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

      {/* History Table */}
      <div className="bg-[#17172a] rounded-2xl overflow-hidden">

        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-bold">
            All Bidding Activities
          </h2>
        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left min-w-[750px]">

            <thead className="bg-[#202039] text-gray-400 text-sm">
              <tr>
                <th className="p-4">Product</th>
                <th className="p-4">Bid Amount</th>
                <th className="p-4">Bid Type</th>
                <th className="p-4">Date</th>
                <th className="p-4">Time</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredHistory.map((bid) => (
                <tr
                  key={bid.id}
                  className="border-t border-gray-800 hover:bg-[#202039] transition"
                >

                  <td className="p-4 font-semibold">
                    <div>{bid.product}</div>

                    <Link
                      to={`/auction/${bid.auctionId}`}
                      className="text-purple-400 text-xs hover:underline"
                    >
                      View Auction
                    </Link>
                  </td>

                  <td className="p-4 text-green-400 font-semibold">
                    ₹{bid.amount.toLocaleString("en-IN")}
                  </td>

                  <td className="p-4 text-gray-300 capitalize">
                    {bid.bidType || "Manual"}
                  </td>

                  <td className="p-4 text-gray-300">
                    {bid.date}
                  </td>

                  <td className="p-4 text-gray-300">
                    {bid.time}
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${badgeClass(
                        bid.status
                      )}`}
                    >
                      {bid.status}
                    </span>
                  </td>

                </tr>
              ))}
            </tbody>

          </table>

          {filteredHistory.length === 0 && (
            <p className="text-gray-400 text-center p-6">
              No bidding history found.
            </p>
          )}

        </div>
      </div>

    </div>
  );
}

export default BiddingHistory;