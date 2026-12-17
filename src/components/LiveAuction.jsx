import { useEffect, useState } from "react";
import {
  Gavel,
  Timer,
  TrendingUp,
  ArrowRight
} from "lucide-react";
import { Link } from "react-router-dom";
import api from "../api/axios";
import { getImageUrl } from "../utils/imageUrl";

const formatTimeLeft = (endTime) => {
  const remaining = new Date(endTime) - new Date();

  if (remaining <= 0) return "Ending now";

  const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
  const hours = Math.floor((remaining / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((remaining / (1000 * 60)) % 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;

  return `${minutes}m`;
};

function LiveAuction() {
  const [auction, setAuction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [failedImageId, setFailedImageId] = useState(null);

  useEffect(() => {
    let isMounted = true;

    // silent = background refresh (never replaces the card with an error)
    const fetchLiveAuction = async (silent) => {
      try {
        const response = await api.get("/auctions", {
          params: { status: "live" }
        });

        const auctions = response.data.data || [];
        const now = Date.now();

        // Feature the live auction that ends soonest
        const liveAuctions = auctions
          .filter((item) => new Date(item.end_time).getTime() > now)
          .sort(
            (a, b) => new Date(a.end_time) - new Date(b.end_time)
          );

        if (isMounted) {
          setAuction(liveAuctions[0] || null);
          setError("");
        }

      } catch (err) {
        console.error("Live auction error:", err);

        if (isMounted && !silent) {
          setError(
            err.response?.data?.message ||
            "Unable to load live auction."
          );
        }
      } finally {
        if (isMounted && !silent) {
          setLoading(false);
        }
      }
    };

    fetchLiveAuction(false);

    const interval = setInterval(() => fetchLiveAuction(true), 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

  const imageError = auction ? failedImageId === auction.id : false;

  return (
    <div className="w-full min-w-0 bg-[#151526] border border-white/10 rounded-2xl p-4 sm:p-6">

      {/* Heading */}
      <div className="flex justify-between items-center mb-5 sm:mb-6">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-white">
            Live Auction
          </h2>

          <p className="text-gray-400 text-xs sm:text-sm mt-1">
            Ending soonest
          </p>
        </div>

        {auction && !loading && !error && (
          <span className="flex items-center gap-2 text-xs font-semibold text-green-400 bg-green-500/10 px-3 py-2 rounded-full">
            <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            LIVE
          </span>
        )}
      </div>

      {/* Loading */}
      {loading && (
        <p className="text-gray-400 text-sm text-center py-10">
          Loading live auction...
        </p>
      )}

      {/* Error */}
      {!loading && error && (
        <p className="text-red-400 text-sm text-center py-10">
          {error}
        </p>
      )}

      {/* No Live Auction */}
      {!loading && !error && !auction && (
        <div className="text-center py-10">
          <Gavel className="mx-auto text-gray-500 mb-3" size={35} />

          <p className="text-white font-medium">
            No live auctions right now
          </p>

          <p className="text-gray-400 text-sm mt-2">
            Check back later for new auctions.
          </p>
        </div>
      )}

      {/* Actual Auction */}
      {!loading && !error && auction && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-7 items-center">

          {/* Auction Image */}
          <div className="w-full h-48 sm:h-64 rounded-xl bg-[#202039] flex items-center justify-center overflow-hidden">

            {auction.image_url && !imageError ? (
              <img
                src={getImageUrl(auction.image_url)}
                alt={auction.title || "Auction item"}
                className="w-full h-full object-cover"
                onError={() => setFailedImageId(auction.id)}
              />
            ) : (
              <Gavel className="text-purple-400" size={65} />
            )}

          </div>

          {/* Auction Information */}
          <div className="min-w-0">

            <p className="text-purple-400 text-xs font-semibold uppercase tracking-wider mb-2">
              Featured Auction
            </p>

            <h3 className="text-white text-xl sm:text-2xl font-bold break-words">
              {auction.title}
            </h3>

            <div className="mt-5 space-y-4">

              {/* Current Bid */}
              <div>
                <p className="text-gray-400 text-sm flex items-center gap-2">
                  <TrendingUp size={16} />
                  Current Bid
                </p>

                <p className="text-purple-400 text-2xl sm:text-3xl font-bold mt-1">
                  ₹{Number(
                    auction.current_price || auction.starting_price || 0
                  ).toLocaleString("en-IN")}
                </p>
              </div>

              {/* Time left */}
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <Timer size={16} />

                Ends in:

                <span className="text-white font-medium">
                  {formatTimeLeft(auction.end_time)}
                </span>
              </div>

              {/* Bids */}
              <div className="flex items-center gap-2 text-gray-400 text-sm">
                <Gavel size={16} />

                <span className="text-white font-medium">
                  {Number(auction.total_bids) || 0}
                </span>

                {Number(auction.total_bids) === 1 ? "bid" : "bids"} so far
              </div>

            </div>

            {/* View Auction */}
            <Link
              to={`/auction/${auction.id}`}
              className="mt-6 inline-flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white px-5 py-3 rounded-xl text-sm font-semibold transition-colors"
            >
              View Auction
              <ArrowRight size={17} />
            </Link>

          </div>
        </div>
      )}
    </div>
  );
}

export default LiveAuction;