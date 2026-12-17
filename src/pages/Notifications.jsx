import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bell,
  Trophy,
  Gavel,
  Clock,
  CreditCard,
  Truck,
  PackageCheck,
  Info,
  TrendingDown,
  CheckCheck,
  Trash2,
} from "lucide-react";
import { useNotifications } from "../context/NotificationContext";

const TYPE_STYLES = {
  outbid: { icon: TrendingDown, color: "text-red-400", bg: "bg-red-500/10" },
  auction_start: { icon: Gavel, color: "text-green-400", bg: "bg-green-500/10" },
  auction_ending: { icon: Clock, color: "text-yellow-400", bg: "bg-yellow-500/10" },
  auction_won: { icon: Trophy, color: "text-yellow-400", bg: "bg-yellow-500/10" },
  auction_lost: { icon: Gavel, color: "text-gray-400", bg: "bg-gray-500/10" },
  payment: { icon: CreditCard, color: "text-blue-400", bg: "bg-blue-500/10" },
  shipping: { icon: Truck, color: "text-purple-400", bg: "bg-purple-500/10" },
  delivery: { icon: PackageCheck, color: "text-green-400", bg: "bg-green-500/10" },
  system: { icon: Info, color: "text-gray-300", bg: "bg-gray-500/10" },
};

const timeAgo = (value) => {
  const timestamp = new Date(value).getTime();

  if (Number.isNaN(timestamp)) return "";

  const seconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));

  if (seconds < 60) return "Just now";

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ${days === 1 ? "day" : "days"} ago`;

  return new Date(timestamp).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};
const ORDER_TYPES = ["auction_won", "payment", "shipping", "delivery"];
function Notifications() {
  const navigate = useNavigate();

  const {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markRead,
    markAllRead,
    remove,
  } = useNotifications();

  const [filter, setFilter] = useState("all");

  const visible =
    filter === "unread"
      ? notifications.filter((item) => !item.is_read)
      : notifications;

   const openNotification = (item) => {
    markRead(item.id);

    if (ORDER_TYPES.includes(item.type)) {
      navigate("/orders");
      return;
    }

    if (item.auction_id) {
      navigate(`/auction/${item.auction_id}`);
    }
  };

  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading notifications...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-white text-center p-10">
        <p className="text-red-400 mb-4">{error}</p>

        <button
          onClick={() => refresh(false)}
          className="bg-purple-600 px-5 py-3 rounded-xl"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="text-white max-w-3xl">

      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Notifications</h1>

          <p className="text-gray-400 mt-2">
            Outbid alerts, auction results and updates.
          </p>
        </div>

        <button
          onClick={markAllRead}
          disabled={unreadCount === 0}
          className="inline-flex items-center justify-center gap-2 bg-[#17172a] border border-gray-700 hover:border-purple-500 disabled:opacity-40 px-4 py-2 rounded-xl text-sm transition"
        >
          <CheckCheck size={18} />
          Mark all as read
        </button>
      </div>

      {/* Filters */}
      <div className="mt-6 flex gap-2">
        {[
          { value: "all", label: `All (${notifications.length})` },
          { value: "unread", label: `Unread (${unreadCount})` },
        ].map((tab) => (
          <button
            key={tab.value}
            onClick={() => setFilter(tab.value)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
              filter === tab.value
                ? "bg-purple-600 text-white"
                : "bg-[#17172a] text-gray-400 hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* List */}
      {visible.length === 0 ? (
        <div className="mt-8 bg-[#151526] border border-white/10 rounded-2xl p-12 text-center">
          <Bell size={40} className="mx-auto text-gray-500" />

          <h2 className="text-xl font-bold mt-4">
            {filter === "unread" ? "No unread notifications" : "No notifications yet"}
          </h2>

          <p className="text-gray-400 mt-2">
            You will be told here when you are outbid or an auction ends.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {visible.map((item) => {
            const style = TYPE_STYLES[item.type] || TYPE_STYLES.system;
            const Icon = style.icon;

            return (
              <div
                key={item.id}
                className={`flex gap-4 rounded-2xl border p-4 transition ${
                  item.is_read
                    ? "bg-[#151526] border-white/10"
                    : "bg-purple-900/20 border-purple-500/40"
                }`}
              >
                <div
                  className={`${style.bg} ${style.color} shrink-0 h-11 w-11 rounded-full flex items-center justify-center`}
                >
                  <Icon size={22} />
                </div>

                <div className="min-w-0 flex-1">

                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      {item.title}

                      {!item.is_read && (
                        <span className="h-2 w-2 rounded-full bg-purple-400" />
                      )}
                    </h3>

                    <span className="text-xs text-gray-500 shrink-0">
                      {timeAgo(item.created_at)}
                    </span>
                  </div>

                  <p className="text-sm text-gray-300 mt-1 break-words">
                    {item.message}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                    {item.auction_id && (
                      <button
                        onClick={() => openNotification(item)}
                        className="text-purple-400 hover:text-purple-300"
                      >
                                               {ORDER_TYPES.includes(item.type)
                          ? "View my orders"
                          : "View auction"}
                      </button>
                    )}

                    {!item.is_read && (
                      <button
                        onClick={() => markRead(item.id)}
                        className="text-gray-400 hover:text-white"
                      >
                        Mark as read
                      </button>
                    )}

                    <button
                      onClick={() => remove(item.id)}
                      className="inline-flex items-center gap-1 text-gray-400 hover:text-red-400"
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>

                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
}

export default Notifications;