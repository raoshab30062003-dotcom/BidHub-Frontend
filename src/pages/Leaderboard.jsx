
import { useEffect, useMemo, useState } from "react";
import { Trophy, Medal, Award, Search } from "lucide-react";
import api from "../api/axios";

const Leaderboard = () => {
  const [leaderboard, setLeaderboard] = useState([]);
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("total_bids");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Fetch leaderboard from backend
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/bids/leaderboard");

        setLeaderboard(response.data.data.leaderboard || []);
      } catch (err) {
        console.error("Leaderboard fetch error:", err);
        setError(
          err.response?.data?.message ||
            "Failed to load leaderboard. Please try again."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchLeaderboard();
  }, []);

  // Search and sort leaderboard
  const filteredLeaderboard = useMemo(() => {
    return leaderboard
      .filter((bidder) =>
        bidder.bidder_name?.toLowerCase().includes(search.toLowerCase())
      )
      .sort((a, b) => {
        return (
          Number(b[sortBy] || 0) - Number(a[sortBy] || 0) ||
          a.bidder_name.localeCompare(b.bidder_name)
        );
      });
  }, [leaderboard, search, sortBy]);

  const topThree = filteredLeaderboard.slice(0, 3);
  const remainingBidders = filteredLeaderboard.slice(3);

  const getRankIcon = (rank) => {
    if (rank === 1) return <Trophy size={22} className="text-yellow-400" />;
    if (rank === 2) return <Medal size={22} className="text-gray-400" />;
    if (rank === 3) return <Award size={22} className="text-orange-400" />;
    return null;
  };

  const getInitials = (name) => {
    return name
      ?.split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  if (loading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-6 text-center">
        <p className="text-red-400">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-lg bg-purple-600 px-5 py-2 text-white hover:bg-purple-700"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-white md:text-3xl">
          Leaderboard
        </h1>
        <p className="mt-2 text-gray-400">
          Discover the top performers in BidHub
        </p>
      </div>

      {/* Search and Sorting */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search
            size={20}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            placeholder="Search bidders..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-700 bg-gray-900 py-3 pl-10 pr-4 text-white outline-none transition focus:border-purple-500"
          />
        </div>

        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="rounded-xl border border-gray-700 bg-gray-900 px-4 py-3 text-white outline-none focus:border-purple-500"
        >
          <option value="total_bids">Sort by Total Bids</option>
          <option value="auctions_participated">
            Sort by Auctions Participated
          </option>
        </select>
      </div>

      {filteredLeaderboard.length === 0 ? (
        <div className="rounded-2xl border border-gray-800 bg-gray-900/50 p-10 text-center">
          <Trophy size={45} className="mx-auto mb-4 text-gray-500" />
          <h2 className="text-xl font-semibold text-white">
            No Bidders Found
          </h2>
          <p className="mt-2 text-gray-400">
            {search
              ? "Try searching with another bidder name."
              : "No leaderboard data is available yet."}
          </p>
        </div>
      ) : (
        <>
          {/* Top Three Bidders */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {topThree.map((bidder, index) => {
              const rank = index + 1;

              return (
                <div
                  key={bidder.bidder_id}
                  className={`relative rounded-2xl border p-6 text-center transition hover:-translate-y-1 ${
                    rank === 1
                      ? "border-yellow-500/40 bg-yellow-500/5"
                      : rank === 2
                      ? "border-gray-500/40 bg-gray-500/5"
                      : "border-orange-500/40 bg-orange-500/5"
                  }`}
                >
                  <div className="mb-4 flex justify-center">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-purple-600/20 text-xl font-bold text-purple-300">
                      {getInitials(bidder.bidder_name)}
                    </div>
                  </div>

                  <div className="mb-3 flex items-center justify-center gap-2">
                    {getRankIcon(rank)}
                    <span className="font-semibold text-white">
                      Rank #{rank}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-white">
                    {bidder.bidder_name}
                  </h2>

                  <div className="mt-5 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-gray-900/70 p-3">
                      <p className="text-2xl font-bold text-purple-400">
                        {bidder.total_bids}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">Total Bids</p>
                    </div>

                    <div className="rounded-xl bg-gray-900/70 p-3">
                      <p className="text-2xl font-bold text-purple-400">
                        {bidder.auctions_participated}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        Auctions Participated
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Complete Leaderboard Table */}
          <div className="overflow-hidden rounded-2xl border border-gray-800 bg-gray-900/50">
            <div className="border-b border-gray-800 p-5">
              <h2 className="text-lg font-semibold text-white">
                All Rankings
              </h2>
              <p className="mt-1 text-sm text-gray-400">
                Rankings based on bidding activity
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left">
                <thead className="bg-gray-800/50 text-sm text-gray-400">
                  <tr>
                    <th className="px-6 py-4">Rank</th>
                    <th className="px-6 py-4">Bidder</th>
                    <th className="px-6 py-4">Total Bids</th>
                    <th className="px-6 py-4">Auctions Participated</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-800">
                  {filteredLeaderboard.map((bidder, index) => (
                    <tr
                      key={bidder.bidder_id}
                      className="transition hover:bg-gray-800/40"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 font-semibold text-white">
                          {getRankIcon(index + 1)}
                          #{index + 1}
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-600/20 text-sm font-bold text-purple-300">
                            {getInitials(bidder.bidder_name)}
                          </div>
                          <span className="font-medium text-white">
                            {bidder.bidder_name}
                          </span>
                        </div>
                      </td>

                      <td className="px-6 py-4 font-semibold text-purple-400">
                        {bidder.total_bids}
                      </td>

                      <td className="px-6 py-4 text-gray-300">
                        {bidder.auctions_participated}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Leaderboard;
