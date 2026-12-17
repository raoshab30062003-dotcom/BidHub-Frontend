import { useEffect, useState, useCallback } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import { ArrowLeft, Gavel } from "lucide-react";
import api from "../api/axios";
import { getImageUrl } from "../utils/imageUrl";
import { useAuth } from "../context/AuthContext";

const STATUS_COLORS = {
  live: "text-green-400",
  scheduled: "text-blue-400",
  ended: "text-gray-400",
  unsold: "text-yellow-400",
};

function AuctionDetails() {
  const { id } = useParams();
  const location = useLocation();
  const { user, isLoggedIn } = useAuth();

  const [auction, setAuction] = useState(null);
  const [auctionImage, setAuctionImage] = useState("");
  const [imageError, setImageError] = useState(false);
  const [recentBids, setRecentBids] = useState([]);
  const [totalBids, setTotalBids] = useState(0);
  const [bidAmount, setBidAmount] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [bidding, setBidding] = useState(false);
  const [error, setError] = useState("");

  // Fetch bidding history (backend sends { bids, pagination })
  const fetchBids = useCallback(async () => {
    try {
      const response = await api.get(`/bids/${id}`);
      const data = response.data.data;

      setRecentBids(Array.isArray(data?.bids) ? data.bids : []);
      setTotalBids(data?.pagination?.totalBids ?? 0);
    } catch (err) {
      console.error("Bidding history error:", err);
    }
  }, [id]);

  // Fetch auction details (silent = background refresh, never shows an error page)
  const fetchAuction = useCallback(
    async (silent = false) => {
      try {
        const response = await api.get(`/auctions/${id}`);
        const auctionData = response.data.data;

        setAuction(auctionData);
        setError("");

        const images = auctionData?.images || [];
        const primaryImage =
          images.find(
            (image) =>
              image.is_primary === 1 ||
              image.is_primary === true ||
              image.is_primary === "1"
          ) || images[0];

        setAuctionImage(primaryImage?.image_url || "");
      } catch (err) {
        console.error("Auction details error:", err);

        if (!silent) {
          setError(
            err.response?.data?.message ||
              "Failed to load auction details."
          );
        }
      } finally {
        setLoading(false);
      }
    },
    [id]
  );

  // Load now, then refresh every 10 seconds
  useEffect(() => {
    fetchAuction();
    fetchBids();

    const timer = setInterval(() => {
      fetchAuction(true);
      fetchBids();
    }, 10000);

    return () => clearInterval(timer);
  }, [fetchAuction, fetchBids]);

  // Calculate current price
  const currentBid = Number(
    auction?.current_price ??
      auction?.starting_price ??
      0
  );

  const startingPrice = Number(auction?.starting_price ?? 0);

  const minimumIncrement = Number(auction?.minimum_increment ?? 1);

  // Calculate remaining time
  const getTimeLeft = () => {
    if (!auction?.end_time) return "Not available";
    if (auction.status === "scheduled") return "Not started yet";
    if (auction.status !== "live") return "Ended";

    const remaining = new Date(auction.end_time) - new Date();

    if (remaining <= 0) return "Ending now";

    const days = Math.floor(remaining / (1000 * 60 * 60 * 24));
    const hours = Math.floor((remaining / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((remaining / (1000 * 60)) % 60);

    return days > 0 ? `${days}d ${hours}h` : `${hours}h ${minutes}m`;
  };

  // Place bid
  const handlePlaceBid = async () => {
    const amount = Number(bidAmount);

    if (!bidAmount || !Number.isFinite(amount) || amount <= 0) {
      setMessage("Please enter a valid bid amount.");
      return;
    }

    if (amount < currentBid + minimumIncrement) {
      setMessage(
        `Your minimum bid must be ₹${(
          currentBid + minimumIncrement
        ).toLocaleString("en-IN")}.`
      );
      return;
    }

    if (!isLoggedIn) {
      setMessage("Please log in before placing a bid.");
      return;
    }

    try {
      setBidding(true);
      setMessage("");

      // The backend expects the field name "bid_amount"
      await api.post(`/bids/${id}`, { bid_amount: amount });

      setMessage("Your bid was placed successfully!");
      setBidAmount("");

      await Promise.all([fetchAuction(true), fetchBids()]);
    } catch (err) {
      console.error("Place bid error:", err);

      setMessage(
        err.response?.data?.message ||
          "Unable to place bid. Please try again."
      );

      // Refresh so the minimum bid shown is the real one
      fetchAuction(true);
      fetchBids();
    } finally {
      setBidding(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading auction details...
      </div>
    );
  }

  // Error state
  if (error || !auction) {
    return (
      <div className="text-white">
        <h1 className="text-2xl font-bold">
          {error || "Auction Not Found"}
        </h1>

        <Link
          to="/auctions"
          className="text-purple-400 mt-4 inline-block"
        >
          Back to Auctions
        </Link>
      </div>
    );
  }

  const isLive = auction.status === "live";
  const seller = auction.seller;

  // Who is who on this auction
  const isOwner =
    Boolean(user) && Number(user.id) === Number(auction.created_by);

  const isLeader =
    Boolean(user) &&
    recentBids.length > 0 &&
    Number(recentBids[0].bidder_id) === Number(user.id);

  return (
    <div className="text-white">

      {/* Back Button */}
      <Link
        to="/auctions"
        className="inline-flex items-center gap-2 text-gray-400 hover:text-white mb-6"
      >
        <ArrowLeft size={18} />
        Back to Auctions
      </Link>

      {/* Product and Bidding Information */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Product Image */}
        <div className="w-full h-[570px] bg-[#17172a] rounded-2xl overflow-hidden flex items-center justify-center">

          {auctionImage && !imageError ? (
            <img
              src={getImageUrl(auctionImage)}
              alt={auction.title || "Auction product"}
              onError={() => setImageError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center gap-3 text-gray-500">
              <Gavel size={65} className="text-purple-400" />
              <p>No product image available</p>
            </div>
          )}

        </div>

        {/* Product Information */}
        <div>

          <span className="text-purple-400 text-sm">
            {auction.category_name || "Uncategorized"}
          </span>

          <h1 className="text-3xl font-bold mt-2">
            {auction.title}
          </h1>

          <p className="text-gray-400 mt-4 whitespace-pre-line">
            {auction.description}
          </p>

          {/* Auction Information */}
          <div className="mt-6 bg-[#17172a] p-6 rounded-2xl">

            <p className="text-gray-400 text-sm">
              {auction.status === "ended"
                ? "Final Price"
                : "Current Highest Bid"}
            </p>

            <h2 className="text-3xl font-bold text-green-400 mt-2">
              ₹{currentBid.toLocaleString("en-IN")}
            </h2>

            <div className="grid grid-cols-2 gap-4 mt-6">

              <div>
                <p className="text-gray-400 text-sm">
                  Starting Price
                </p>
                <p className="font-semibold mt-1">
                  ₹{startingPrice.toLocaleString("en-IN")}
                </p>
              </div>

              <div>
                <p className="text-gray-400 text-sm">
                  Total Bids
                </p>
                <p className="font-semibold mt-1">
                  {totalBids}
                </p>
              </div>

              <div>
                <p className="text-gray-400 text-sm">
                  Time Remaining
                </p>
                <p className="font-semibold mt-1">
                  {getTimeLeft()}
                </p>
              </div>

              <div>
                <p className="text-gray-400 text-sm">
                  Status
                </p>
                <p
                  className={`font-semibold mt-1 capitalize ${
                    STATUS_COLORS[auction.status] || "text-gray-400"
                  }`}
                >
                  {auction.status}
                </p>
              </div>

            </div>
          </div>

          {/* Place Bid Section */}
          <div className="mt-6 bg-[#17172a] p-6 rounded-2xl">

            <h2 className="text-xl font-bold mb-4">
              Place Your Bid
            </h2>

            {!isLive ? (
              auction.status === "ended" && auction.winner ? (
                <div className="rounded-xl bg-green-500/10 border border-green-500/20 p-4">
                  <p className="text-green-400 font-semibold">
                    {user && Number(user.id) === Number(auction.winner.id)
                      ? "You won this auction!"
                      : "This auction has ended."}
                  </p>

                  <p className="text-gray-300 text-sm mt-2">
                    Winner:{" "}
                    <span className="font-semibold">
                      {auction.winner.name}
                    </span>{" "}
                    with ₹{Number(auction.winner.amount).toLocaleString("en-IN")}
                  </p>
                </div>
              ) : (
                <p className="text-yellow-400">
                  {auction.status === "scheduled"
                    ? "This auction has not started yet."
                    : "Bidding is unavailable because this auction is not live."}
                </p>
              )
            ) : !isLoggedIn ? (
              <p className="text-gray-300">
                <Link
                  to="/login"
                  state={{ from: location }}
                  className="text-purple-400 hover:text-purple-300 font-semibold"
                >
                  Log in
                </Link>{" "}
                to place a bid.
              </p>
            ) : isOwner ? (
              <p className="text-yellow-400">
                You listed this auction, so you cannot bid on it.
              </p>
            ) : isLeader ? (
              <div className="rounded-xl bg-green-500/10 border border-green-500/20 p-4">
                <p className="text-green-400 font-semibold">
                  You are the highest bidder.
                </p>

                <p className="text-gray-300 text-sm mt-2">
                  You can bid again if someone outbids you. You will get a
                  notification.
                </p>
              </div>
            ) : (
              <>
                <p className="text-gray-400 text-sm mb-3">
                  Minimum next bid: ₹
                  {(currentBid + minimumIncrement).toLocaleString("en-IN")}
                </p>

                <input
                  type="number"
                  min={currentBid + minimumIncrement}
                  placeholder="Enter your bid amount"
                  value={bidAmount}
                  onChange={(e) => {
                    setBidAmount(e.target.value);
                    setMessage("");
                  }}
                  className="w-full bg-[#0b0b16] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-purple-500"
                />

                <button
                  onClick={handlePlaceBid}
                  disabled={bidding}
                  className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 p-3 rounded-lg font-semibold mt-4"
                >
                  <Gavel size={18} className="inline mr-2" />
                  {bidding ? "Placing Bid..." : "Place Bid"}
                </button>
              </>
            )}

            {message && (
              <p className="text-sm text-yellow-400 mt-3">
                {message}
              </p>
            )}

          </div>
        </div>
      </div>

      {/* Recent Bidding History */}
      <div className="mt-8 bg-[#17172a] p-6 rounded-2xl">

        <h2 className="text-xl font-bold mb-5">
          Recent Bids
        </h2>

        {recentBids.length > 0 ? (
          <div className="space-y-4">

            {recentBids.map((bid, index) => {
              const amount = Number(bid.bid_amount ?? 0);

              const bidderName = bid.bidder_name || "Bidder";

              const isMine =
                Boolean(user) && Number(bid.bidder_id) === Number(user.id);

              const bidDate = bid.bid_time
                ? new Date(bid.bid_time).toLocaleString()
                : "Recently";

              return (
                <div
                  key={bid.id || index}
                  className="flex justify-between items-center border-b border-gray-700 pb-4"
                >
                  <div>
                    <p className="font-semibold">
                      {bidderName}
                      {isMine && (
                        <span className="ml-2 text-xs text-purple-400">
                          (You)
                        </span>
                      )}
                    </p>

                    <p className="text-sm text-gray-400">
                      {bidDate}
                    </p>
                  </div>

                  <p className="font-bold text-green-400">
                    ₹{amount.toLocaleString("en-IN")}
                  </p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-400">
            No bids have been placed yet.
          </p>
        )}

      </div>

      {/* Seller Information */}
      <div className="mt-8 bg-[#17172a] p-6 rounded-2xl">

        <h2 className="text-xl font-bold mb-5">
          Seller Information
        </h2>

        {seller ? (
          <div className="flex items-center gap-4">

            <div className="w-16 h-16 shrink-0 rounded-full bg-purple-600/30 text-purple-300 flex items-center justify-center text-2xl font-bold">
              {seller.name?.charAt(0).toUpperCase() || "S"}
            </div>

            <div>
              <h3 className="font-bold text-lg">
                {seller.name}
              </h3>

              <p className="text-gray-400 text-sm mt-1">
                {seller.average_rating !== null
                  ? `⭐ ${seller.average_rating} (${seller.review_count} ${
                      seller.review_count === 1 ? "review" : "reviews"
                    })`
                  : "No reviews yet"}
              </p>

              <p className="text-gray-400 text-sm">
                {seller.sold_auctions} successful{" "}
                {seller.sold_auctions === 1 ? "sale" : "sales"} ·{" "}
                {seller.total_auctions} auctions listed
              </p>
            </div>

          </div>
        ) : (
          <p className="text-gray-400">
            Seller information is not available.
          </p>
        )}

      </div>

    </div>
  );
}

export default AuctionDetails;