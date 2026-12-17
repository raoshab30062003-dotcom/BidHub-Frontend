import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Gavel,
  Clock,
  ArrowUpRight
} from "lucide-react";
import { getImageUrl } from "../utils/imageUrl";

// Badge text and color for each auction status
const STATUS_BADGES = {
  live: { label: "LIVE", className: "bg-green-500/90" },
  scheduled: { label: "UPCOMING", className: "bg-blue-500/90" },
  ended: { label: "ENDED", className: "bg-gray-600/90" },
  unsold: { label: "UNSOLD", className: "bg-yellow-600/90" },
};

// What the big price means for each status
const PRICE_LABELS = {
  live: "Current Highest Bid",
  scheduled: "Opening Bid",
  ended: "Final Price",
  unsold: "Starting Price",
};

function AuctionCard({ auction }) {
  const [imageError, setImageError] = useState(false);

  const badge = STATUS_BADGES[auction.status] || {
    label: String(auction.status || "unknown").toUpperCase(),
    className: "bg-gray-600/90",
  };

  const priceLabel = PRICE_LABELS[auction.status] || "Current Highest Bid";

  const totalBids = Number(auction.totalBids) || 0;

  return (
    <div className="bg-[#151526] border border-white/10 rounded-2xl overflow-hidden hover:border-purple-500/60 hover:-translate-y-1 transition duration-300 group">

      {/* Product Image */}
      <div className="relative h-52 bg-[#222238] overflow-hidden flex items-center justify-center">

        {auction.image && !imageError ? (
          <img
            src={getImageUrl(auction.image)}
            alt={auction.title || "Auction product"}
            onError={() => setImageError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
          />
        ) : (
          <Gavel
            size={55}
            className="text-purple-400"
          />
        )}

        {/* Status Badge */}
        <span
          className={`absolute top-4 left-4 ${badge.className} text-white text-xs font-bold px-3 py-2 rounded-full`}
        >
          ● {badge.label}
        </span>

        {/* Category */}
        <span className="absolute bottom-4 right-4 bg-black/70 text-white text-xs px-3 py-2 rounded-full">
          {auction.category || "Uncategorized"}
        </span>

      </div>

      {/* Product Details */}
      <div className="p-5">

        <h2 className="text-white text-lg font-bold truncate">
          {auction.title}
        </h2>

        {/* Bid Information */}
        <div className="mt-5">

          <p className="text-gray-400 text-sm">
            {priceLabel}
          </p>

          <h3 className="text-purple-400 text-2xl font-bold mt-1">
            ₹{Number(auction.currentBid || 0).toLocaleString("en-IN")}
          </h3>

        </div>

        {/* Additional Information */}
        <div className="flex justify-between gap-2 mt-5 text-sm">

          <div className="text-gray-400">
            <Clock size={16} className="inline mr-1" />
            {auction.timeLeft}
          </div>

          <div className="text-gray-400">
            <Gavel size={16} className="inline mr-1" />
            {totalBids} {totalBids === 1 ? "Bid" : "Bids"}
          </div>

        </div>

        {/* Starting Price */}
        <div className="border-t border-white/10 mt-5 pt-4 flex justify-between items-center">

          <div>
            <p className="text-gray-500 text-xs">
              Starting Price
            </p>

            <p className="text-white font-semibold mt-1">
              ₹{Number(auction.startingPrice || 0).toLocaleString("en-IN")}
            </p>
          </div>

          <Link
            to={`/auction/${auction.id}`}
            className="bg-purple-600 hover:bg-purple-500 text-white px-4 py-3 rounded-xl flex items-center gap-2 text-sm font-semibold transition"
          >
            Details
            <ArrowUpRight size={16} />
          </Link>

        </div>

      </div>

    </div>
  );
}

export default AuctionCard;