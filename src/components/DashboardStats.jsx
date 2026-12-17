
import { useEffect, useState } from "react";
import {
  Users,
  Gavel,
  Radio,
  TrendingUp,
  ArrowUpRight
} from "lucide-react";
import api from "../api/axios";

const statConfig = [
  {
    title: "Total Users",
    icon: Users,
    color: "text-blue-400",
    bg: "bg-blue-500/10",
    getValue: (dashboard) => dashboard.users.total_users
  },
  {
    title: "Live Auctions",
    icon: Gavel,
    color: "text-purple-400",
    bg: "bg-purple-500/10",
    getValue: (dashboard) => dashboard.auctions.live_auctions
  },
  {
    title: "Unique Bidders",
    icon: Radio,
    color: "text-green-400",
    bg: "bg-green-500/10",
    getValue: (dashboard) => dashboard.bids.unique_bidders
  },
  {
    title: "Total Bids",
    icon: TrendingUp,
    color: "text-orange-400",
    bg: "bg-orange-500/10",
    getValue: (dashboard) => dashboard.bids.total_bids
  }
];

function DashboardStats() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchDashboardStats = async () => {
      try {
        setLoading(true);
        setError("");

               const response = await api.get("/admin/dashboard");

        setDashboard(response.data.dashboard);
      } catch (err) {
        console.error("Dashboard statistics error:", err);

        setError(
          err.response?.data?.message ||
          "Unable to load dashboard statistics."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardStats();
  }, []);

  return (
    <section className="mb-8 w-full min-w-0">

      {/* Heading */}
      <div className="mb-5 sm:mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-white">
          Dashboard Overview
        </h1>

        <p className="text-gray-400 text-sm sm:text-base mt-2">
          Monitor your auction platform performance.
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-5">
          {statConfig.map((item) => (
            <div
              key={item.title}
              className="h-36 animate-pulse rounded-2xl border border-white/10 bg-[#151526]"
            />
          ))}
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="rounded-xl border border-red-500/20 bg-red-500/10 p-5">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {/* Statistics Grid */}
      {!loading && !error && dashboard && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-5">

          {statConfig.map((item) => {
            const Icon = item.icon;
            const value = item.getValue(dashboard);

            return (
              <div
                key={item.title}
                className="min-w-0 bg-[#151526] border border-white/10 rounded-2xl p-4 sm:p-5 hover:border-purple-500/50 transition"
              >

                <div className="flex justify-between items-center gap-3">

                  <div className="min-w-0">
                    <p className="text-gray-400 text-sm">
                      {item.title}
                    </p>

                    <h2 className="text-2xl sm:text-3xl font-bold text-white mt-3">
                      {Number(value || 0).toLocaleString("en-IN")}
                    </h2>
                  </div>

                  <div
                    className={`${item.bg} ${item.color} p-3 sm:p-4 rounded-xl shrink-0`}
                  >
                    <Icon size={24} />
                  </div>

                </div>

                <div className="flex items-center gap-1 mt-5 text-sm text-gray-500">
                  <ArrowUpRight size={17} className="text-purple-400" />
                  <span>Live database statistics</span>
                </div>

              </div>
            );
          })}

        </div>
      )}

    </section>
  );
}

export default DashboardStats;
