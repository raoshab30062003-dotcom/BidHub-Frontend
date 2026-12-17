import { useEffect, useState } from "react";
import { Trophy } from "lucide-react";
import api from "../api/axios";

const colors = [
  "bg-yellow-600",
  "bg-blue-600",
  "bg-purple-600",
  "bg-green-600",
  "bg-pink-600"
];

function TopBidders() {
  const [topBidders, setTopBidders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchTopBidders = async () => {
      try {
        const response = await api.get("/bids/leaderboard");

        // Backend sends { data: { leaderboard: [...] } }
        const leaderboard = response.data.data?.leaderboard || [];

        if (isMounted) {
          setTopBidders(leaderboard);
          setError("");
        }
      } catch (err) {
        console.error("Leaderboard error:", err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
            "Unable to load leaderboard."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchTopBidders();

    const interval = setInterval(fetchTopBidders, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="w-full min-w-0 bg-[#151526] border border-white/10 rounded-2xl p-4 sm:p-5">

      {/* Heading */}
      <div className="flex justify-between items-center mb-5 sm:mb-6">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Top Bidders
          </h2>

          <p className="text-gray-400 text-xs sm:text-sm mt-1">
            Highest bidding activity
          </p>
        </div>

        <Trophy className="text-yellow-400 shrink-0" size={23} />
      </div>

      {/* Loading */}
      {loading && (
        <p className="text-gray-400 text-sm py-5 text-center">
          Loading leaderboard...
        </p>
      )}

      {/* Error */}
      {!loading && error && (
        <p className="text-red-400 text-sm py-5 text-center">
          {error}
        </p>
      )}

      {/* Empty State */}
      {!loading && !error && topBidders.length === 0 && (
        <p className="text-gray-400 text-sm py-5 text-center">
          No leaderboard data available.
        </p>
      )}

      {/* Leaderboard */}
      {!loading && !error && topBidders.length > 0 && (
        <div className="space-y-4">

          {topBidders.slice(0, 5).map((bidder, index) => {
            const initials = bidder.bidder_name
              ?.split(" ")
              .map((word) => word[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={bidder.bidder_id}
                className="flex items-center justify-between gap-3 border-b border-white/5 pb-4 last:border-0"
              >

                <div className="flex items-center gap-3 min-w-0">

                  {/* Rank */}
                  <span className="text-gray-400 text-sm font-bold w-4 shrink-0">
                    {index + 1}
                  </span>

                  {/* Avatar */}
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 shrink-0 rounded-full ${
                      colors[index % colors.length]
                    } flex items-center justify-center text-white font-bold text-sm`}
                  >
                    {initials || "U"}
                  </div>

                  {/* User Details */}
                  <div className="min-w-0">
                    <h3 className="text-white text-sm sm:text-base font-medium truncate">
                      {bidder.bidder_name}
                    </h3>

                    <p className="text-gray-400 text-xs mt-1">
                      {Number(bidder.auctions_participated) || 0} auctions
                    </p>
                  </div>

                </div>

                {/* Total Bids */}
                <div className="text-right shrink-0">
                  <p className="text-purple-400 text-sm sm:text-base font-semibold">
                    {Number(bidder.total_bids) || 0}
                  </p>

                  <p className="text-gray-400 text-xs mt-1">
                    Total bids
                  </p>
                </div>

              </div>
            );
          })}

        </div>
      )}
    </div>
  );
}

export default TopBidders;