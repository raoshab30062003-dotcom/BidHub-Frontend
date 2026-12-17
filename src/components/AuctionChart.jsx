import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from "recharts";
import api from "../api/axios";

function AuctionChart() {
  const [auctionData, setAuctionData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchWeeklyActivity = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await api.get("/admin/dashboard");

        // Hourly counts (UTC): [{ bucket: "2026-11-30T14:00:00Z", total_bids }]
        const buckets =
          response.data.dashboard?.weeklyBidActivity || [];

        // Group the hourly counts into the admin's LOCAL days
        const countsByDay = {};

        for (const item of buckets) {
          const time = new Date(item.bucket);

          if (Number.isNaN(time.getTime())) continue;

          const dayKey = time.toLocaleDateString("en-CA"); // YYYY-MM-DD

          countsByDay[dayKey] =
            (countsByDay[dayKey] || 0) + Number(item.total_bids);
        }

        // Create all seven days, including days with zero bids
        const today = new Date();
        const lastSevenDays = [];

        for (let i = 6; i >= 0; i--) {
          const date = new Date(today);
          date.setDate(today.getDate() - i);

          lastSevenDays.push({
            day: date.toLocaleDateString("en-IN", {
              weekday: "short"
            }),
            bids: countsByDay[date.toLocaleDateString("en-CA")] || 0
          });
        }

        setAuctionData(lastSevenDays);
      } catch (err) {
        console.error("Weekly bidding activity error:", err);

        setError(
          err.response?.data?.message ||
            "Unable to load bidding activity."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchWeeklyActivity();
  }, []);

  return (
    <div className="w-full min-w-0 bg-[#151526] border border-white/10 rounded-2xl p-3 sm:p-5 mt-6 sm:mt-8">

      {/* Heading */}
      <div className="mb-5 sm:mb-6">
        <h2 className="text-lg sm:text-xl font-bold text-white">
          Auction Overview
        </h2>

        <p className="text-gray-400 text-xs sm:text-sm mt-1">
          Bidding activity during the last 7 days
        </p>
      </div>

      {/* Loading */}
      {loading && (
        <div className="h-[250px] sm:h-[300px] flex items-center justify-center text-gray-400">
          Loading bidding activity...
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="h-[250px] flex items-center justify-center text-red-400 text-sm">
          {error}
        </div>
      )}

      {/* Chart */}
      {!loading && !error && (
        <div className="w-full h-[250px] sm:h-[300px] min-w-0">

          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={auctionData}
              margin={{
                top: 10,
                right: 5,
                left: -20,
                bottom: 0
              }}
            >

              <defs>
                <linearGradient
                  id="bidGradient"
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor="#9333ea"
                    stopOpacity={0.5}
                  />

                  <stop
                    offset="95%"
                    stopColor="#9333ea"
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>

              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#33334a"
                vertical={false}
              />

              <XAxis
                dataKey="day"
                stroke="#9ca3af"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                interval="preserveStartEnd"
              />

              <YAxis
                stroke="#9ca3af"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11 }}
                width={40}
                allowDecimals={false}
              />

              <Tooltip
                contentStyle={{
                  backgroundColor: "#151526",
                  border: "1px solid #9333ea",
                  borderRadius: "10px",
                  color: "#ffffff",
                  fontSize: "12px"
                }}
                labelStyle={{
                  color: "#c084fc"
                }}
                formatter={(value) => [
                  `${value} bids`,
                  "Total Bids"
                ]}
              />

              <Area
                type="monotone"
                dataKey="bids"
                stroke="#a855f7"
                strokeWidth={3}
                fill="url(#bidGradient)"
                activeDot={{
                  r: 5,
                  fill: "#a855f7"
                }}
              />

            </AreaChart>
          </ResponsiveContainer>

        </div>
      )}

    </div>
  );
}

export default AuctionChart;