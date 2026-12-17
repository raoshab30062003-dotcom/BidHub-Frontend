
import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import api from "../api/axios";

const colors = [
  "bg-blue-600",
  "bg-pink-600",
  "bg-green-600",
  "bg-orange-600",
  "bg-purple-600"
];

// Calculate time ago
const getTimeAgo = (date) => {
  const timestamp = new Date(date).getTime();

  if (Number.isNaN(timestamp)) {
    return "Time unavailable";
  }

  const seconds = Math.max(
    0,
    Math.floor((Date.now() - timestamp) / 1000)
  );

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minutes ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hours ago`;

  const days = Math.floor(hours / 24);
  return `${days} days ago`;
};

function RecentBidders() {
  const [bidders, setBidders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchRecentBidders = async () => {
      try {
        const token = localStorage.getItem("token");

        const response = await api.get("/admin/dashboard", {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const recentBids =
          response.data.dashboard?.recentActivity?.bids || [];

        if (isMounted) {
          setBidders(recentBids);
          setError("");
        }
      } catch (err) {
        console.error("Recent bidders error:", err);

        if (isMounted) {
          setError(
            err.response?.data?.message ||
            "Unable to load recent bidders."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchRecentBidders();

    const interval = setInterval(fetchRecentBidders, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  return (
    <div className="w-full min-w-0 bg-[#151526] border border-white/10 rounded-2xl p-4 sm:p-5">

      {/* Heading */}
      <div className="flex justify-between items-center mb-5 sm:mb-6 gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Recent Bidders
          </h2>

          <p className="text-gray-400 text-xs sm:text-sm mt-1">
            Latest bidding activity
          </p>
        </div>

        <Clock className="text-purple-400 shrink-0" size={22} />
      </div>

      {/* Loading */}
      {loading && (
        <p className="text-gray-400 text-sm py-5 text-center">
          Loading recent bidders...
        </p>
      )}

      {/* Error */}
      {!loading && error && (
        <p className="text-red-400 text-sm py-5 text-center">
          {error}
        </p>
      )}

      {/* Empty State */}
      {!loading && !error && bidders.length === 0 && (
        <p className="text-gray-400 text-sm py-5 text-center">
          No bidding activity yet.
        </p>
      )}

      {/* Bidders List */}
      {!loading && !error && bidders.length > 0 && (
        <div className="space-y-4 sm:space-y-5">

          {bidders.map((bidder, index) => {
            const initials = bidder.bidder_name
              ?.split(" ")
              .map((word) => word[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();

            return (
              <div
                key={bidder.id}
                className="flex items-center justify-between gap-2 sm:gap-3 border-b border-white/5 pb-4 last:border-0"
              >

                <div className="flex items-center gap-2 sm:gap-3 min-w-0">

                  {/* Avatar */}
                  <div
                    className={`w-9 h-9 sm:w-11 sm:h-11 shrink-0 rounded-full ${
                      colors[index % colors.length]
                    } flex items-center justify-center text-white text-sm sm:text-base font-bold`}
                  >
                    {initials || "U"}
                  </div>

                  {/* Bidder Details */}
                  <div className="min-w-0">
                    <h3 className="text-white text-sm sm:text-base font-medium truncate">
                      {bidder.bidder_name}
                    </h3>

                    <p className="text-gray-500 text-[11px] sm:text-xs mt-1">
                      {getTimeAgo(bidder.bid_time)}
                    </p>
                  </div>

                </div>

                {/* Bid Amount */}
                <div className="text-right shrink-0">
                  <p className="text-purple-400 text-sm sm:text-base font-semibold">
                    ₹{Number(bidder.bid_amount).toLocaleString("en-IN")}
                  </p>

                  <p className="text-gray-400 text-[11px] sm:text-xs mt-1 capitalize">
                    {bidder.bid_type || "Manual"} bid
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

export default RecentBidders;
