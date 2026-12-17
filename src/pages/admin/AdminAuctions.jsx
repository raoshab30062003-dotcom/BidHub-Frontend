import { useCallback, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Plus, Search, X, Trophy } from "lucide-react";
import api from "../../api/axios";

const STATUSES = [
  "all",
  "draft",
  "scheduled",
  "live",
  "ended",
  "unsold",
  "cancelled",
];

const badgeClass = {
  draft: "bg-gray-500/20 text-gray-300",
  scheduled: "bg-blue-500/20 text-blue-400",
  live: "bg-green-500/20 text-green-400",
  ended: "bg-purple-500/20 text-purple-300",
  unsold: "bg-yellow-500/20 text-yellow-400",
  cancelled: "bg-red-500/20 text-red-400",
};

const formatDate = (value) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

function AdminAuctions() {
  const location = useLocation();

  const [auctions, setAuctions] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(location.state?.message || "");

  // "End auction now" dialog
  const [endTarget, setEndTarget] = useState(null);
  const [leader, setLeader] = useState(null);
  const [leaderLoading, setLeaderLoading] = useState(false);
  const [endReason, setEndReason] = useState("");
  const [endError, setEndError] = useState("");
  const [ending, setEnding] = useState(false);

  const fetchAuctions = useCallback(async () => {
    try {
      setLoading(true);

      const response = await api.get("/auctions/admin/all", {
        params: {
          page,
          limit: 10,
          ...(status !== "all" && { status }),
          ...(query && { search: query }),
        },
      });

      setAuctions(response.data.auctions || []);
      setPagination(response.data.pagination || null);
      setError("");
    } catch (err) {
      console.error("Admin auctions error:", err);
      setError(err.response?.data?.message || "Unable to load auctions.");
    } finally {
      setLoading(false);
    }
  }, [page, status, query]);

  useEffect(() => {
    fetchAuctions();
  }, [fetchAuctions]);

  const runAction = async (auction, label, request) => {
    try {
      setBusyId(auction.id);
      setNotice("");
      setError("");

      await request();

      setNotice(`${label}: "${auction.title}"`);
      await fetchAuctions();
    } catch (err) {
      setError(err.response?.data?.message || "Action failed.");
    } finally {
      setBusyId(null);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  };

  // Open the dialog and load the current highest bidder
  const openEndDialog = async (auction) => {
    setEndTarget(auction);
    setLeader(null);
    setEndReason("");
    setEndError("");
    setLeaderLoading(true);

    try {
      const response = await api.get(
        `/auctions/admin/${auction.id}/details`,
        { params: { page: 1, limit: 1 } }
      );

      setLeader(response.data.biddingDetails?.highestBidder || null);
    } catch (err) {
      setEndError(
        err.response?.data?.message ||
          "Unable to load the current highest bidder."
      );
    } finally {
      setLeaderLoading(false);
    }
  };

  const closeEndDialog = () => {
    if (!ending) setEndTarget(null);
  };

  const confirmEnd = async () => {
    try {
      setEnding(true);
      setEndError("");

      const response = await api.patch(
        `/auctions/${endTarget.id}/force-end`,
        { reason: endReason.trim() }
      );

      const winner = response.data.result?.winner;

      setNotice(
        winner
          ? `Ended "${endTarget.title}". Winner: ${winner.name} (₹${Number(
              winner.amount
            ).toLocaleString("en-IN")}).`
          : `Ended "${endTarget.title}" with no valid bids (unsold).`
      );

      setEndTarget(null);
      await fetchAuctions();
    } catch (err) {
      setEndError(
        err.response?.data?.message || "Unable to end the auction."
      );
    } finally {
      setEnding(false);
    }
  };

  const buttonClass =
    "px-3 py-1 rounded-lg text-xs font-semibold disabled:opacity-50 transition";

  return (
    <div className="text-white">

      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Manage Auctions</h1>
          <p className="text-gray-400 mt-2">
            Create, schedule and end auctions.
          </p>
        </div>

        <Link
          to="/admin/auctions/new"
          className="inline-flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 px-5 py-3 rounded-xl font-semibold transition"
        >
          <Plus size={18} />
          Add Auction
        </Link>
      </div>

      {/* Messages */}
      {notice && (
        <p className="mt-6 text-sm text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
          {notice}
        </p>
      )}

      {error && (
        <p className="mt-6 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
          {error}
        </p>
      )}

      {/* Search and status filters */}
      <div className="mt-6 flex flex-col lg:flex-row gap-4">

        <form
          onSubmit={handleSearch}
          className="flex items-center gap-3 bg-[#17172a] border border-gray-700 rounded-xl px-4 flex-1"
        >
          <Search size={20} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search by title or category..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full bg-transparent py-3 outline-none text-white"
          />
        </form>

        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((item) => (
            <button
              key={item}
              onClick={() => {
                setStatus(item);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition ${
                status === item
                  ? "bg-purple-600 text-white"
                  : "bg-[#17172a] text-gray-400 hover:text-white"
              }`}
            >
              {item}
            </button>
          ))}
        </div>

      </div>

      {/* Table */}
      <div className="mt-6 bg-[#17172a] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">

          <table className="w-full text-left min-w-[900px]">

            <thead className="bg-[#202039] text-gray-400 text-sm">
              <tr>
                <th className="p-4">Auction</th>
                <th className="p-4">Status</th>
                <th className="p-4">Current Price</th>
                <th className="p-4">Starts</th>
                <th className="p-4">Ends</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {auctions.map((auction) => {
                const busy = busyId === auction.id;
                const isPublic = ["scheduled", "live", "ended", "unsold"].includes(
                  auction.status
                );

                return (
                  <tr
                    key={auction.id}
                    className="border-t border-gray-800 hover:bg-[#202039] transition"
                  >
                    <td className="p-4">
                      <p className="font-semibold">{auction.title}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {auction.category_name}
                      </p>
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${
                          badgeClass[auction.status]
                        }`}
                      >
                        {auction.status}
                      </span>
                    </td>

                    <td className="p-4 text-green-400 font-semibold">
                      ₹{Number(auction.current_price).toLocaleString("en-IN")}
                    </td>

                    <td className="p-4 text-gray-300 text-sm">
                      {formatDate(auction.start_time)}
                    </td>

                    <td className="p-4 text-gray-300 text-sm">
                      {formatDate(auction.end_time)}
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">

                        {auction.status === "draft" && (
                          <>
                                                      <Link
                              to={`/admin/auctions/${auction.id}/edit`}
                              className={`${buttonClass} bg-[#2a2a45] hover:bg-[#33335a]`}
                            >
                              Edit
                            </Link>
                            
                            <button
                              disabled={busy}
                              onClick={() =>
                                runAction(auction, "Scheduled", () =>
                                  api.patch(`/auctions/${auction.id}/schedule`)
                                )
                              }
                              className={`${buttonClass} bg-blue-600 hover:bg-blue-500`}
                            >
                              Schedule
                            </button>

                            <button
                              disabled={busy}
                              onClick={() => {
                                if (window.confirm(`Cancel "${auction.title}"?`)) {
                                  runAction(auction, "Cancelled", () =>
                                    api.delete(`/auctions/${auction.id}`)
                                  );
                                }
                              }}
                              className={`${buttonClass} bg-red-600/80 hover:bg-red-600`}
                            >
                              Cancel
                            </button>
                          </>
                        )}

                        {auction.status === "live" && (
                          <button
                            disabled={busy}
                            onClick={() => openEndDialog(auction)}
                            className={`${buttonClass} bg-orange-600 hover:bg-orange-500`}
                          >
                            End &amp; Pick Winner
                          </button>
                        )}

                        {isPublic && (
                          <Link
                            to={`/auction/${auction.id}`}
                            className={`${buttonClass} bg-[#2a2a45] hover:bg-[#33335a]`}
                          >
                            View
                          </Link>
                        )}

                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>

          </table>

          {loading && (
            <p className="text-gray-400 text-center p-6">Loading auctions...</p>
          )}

          {!loading && auctions.length === 0 && (
            <p className="text-gray-400 text-center p-6">No auctions found.</p>
          )}

        </div>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm text-gray-400">
          <span>
            Page {pagination.currentPage} of {pagination.totalPages} (
            {pagination.totalAuctions} auctions)
          </span>

          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-4 py-2 rounded-lg bg-[#17172a] disabled:opacity-40 hover:text-white"
            >
              Previous
            </button>

            <button
              disabled={page >= pagination.totalPages}
              onClick={() => setPage(page + 1)}
              className="px-4 py-2 rounded-lg bg-[#17172a] disabled:opacity-40 hover:text-white"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* End auction dialog */}
      {endTarget && (
        <div className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#17172a] border border-white/10 rounded-2xl p-6">

            <div className="flex items-start justify-between gap-3">
              <h2 className="text-xl font-bold">End auction now?</h2>

              <button
                onClick={closeEndDialog}
                aria-label="Close"
                className="text-gray-400 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <p className="text-gray-400 text-sm mt-2">{endTarget.title}</p>

            <div className="mt-5 rounded-xl bg-[#0b0b16] border border-gray-700 p-4">
              {leaderLoading ? (
                <p className="text-gray-400 text-sm">
                  Checking the current highest bidder...
                </p>
              ) : leader ? (
                <div className="flex items-center gap-3">
                  <Trophy className="text-yellow-400 shrink-0" size={24} />

                  <div>
                    <p className="text-xs text-gray-400">
                      Current highest bidder (will win)
                    </p>
                    <p className="font-semibold">{leader.bidder_name}</p>
                    <p className="text-green-400 font-semibold">
                      ₹{Number(leader.bid_amount).toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-yellow-400 text-sm">
                  There are no valid bids yet. The auction will end as unsold.
                </p>
              )}
            </div>

            <label className="block text-sm text-gray-300 mt-5 mb-2">
              Reason (optional, saved in the admin activity log)
            </label>

            <textarea
              value={endReason}
              onChange={(e) => setEndReason(e.target.value)}
              rows={3}
              maxLength={500}
              placeholder="e.g. Seller asked to close early"
              className="w-full bg-[#0b0b16] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-purple-500"
            />

            <p className="text-xs text-gray-500 mt-3">
              This cannot be undone. The winner gets a message and an order
              with a 24-hour payment deadline.
            </p>

            {endError && (
              <p className="mt-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
                {endError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={closeEndDialog}
                disabled={ending}
                className="px-5 py-2 rounded-lg bg-[#2a2a45] hover:bg-[#33335a] disabled:opacity-50"
              >
                Keep running
              </button>

              <button
                onClick={confirmEnd}
                disabled={ending || leaderLoading}
                className="px-5 py-2 rounded-lg bg-orange-600 hover:bg-orange-500 font-semibold disabled:opacity-50"
              >
                {ending ? "Ending..." : "End auction"}
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default AdminAuctions;