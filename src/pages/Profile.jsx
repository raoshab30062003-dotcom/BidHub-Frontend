import { useCallback, useEffect, useState } from "react";

import {
  User,
  Mail,
  Phone,
  Calendar,
  Trophy,
  Gavel,
  Target,
  Star,
} from "lucide-react";

import api from "../api/axios";
import { getImageUrl } from "../utils/imageUrl";
import { fetchAllMyBids } from "../utils/fetchAllMyBids";

const isCancelledBid = (bid) =>
  bid.is_cancelled === 1 || bid.is_cancelled === true;

const formatDate = (value) => {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Not available";

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

function Profile() {
  const [userProfile, setUserProfile] = useState({
    name: "",
    email: "",
    role: "",
    phone: "",
    joinedDate: "",
    profileImage: "",
  });

  const [stats, setStats] = useState({
    totalBids: 0,
    auctionsWon: 0,
    activeBids: 0,
    auctionsEntered: 0,
  });

  const [avatarError, setAvatarError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [profileResponse, bids] = await Promise.all([
        api.get("/users/profile"),
        fetchAllMyBids(),
      ]);

      const user = profileResponse.data?.user;

      if (!user) {
        throw new Error("Unable to fetch user profile.");
      }

      setUserProfile({
        name: user.name || "",
        email: user.email || "",
        role: user.role || "",
        phone: user.phone || "",
        joinedDate: user.created_at ? formatDate(user.created_at) : "",
        profileImage: user.profile_image || "",
      });

      setAvatarError(false);

      // Cancelled bids are not counted
      const validBids = bids.filter((bid) => !isCancelledBid(bid));

      const auctionsEntered = new Set(
        validBids.map((bid) => bid.auction_id)
      );

      const liveAuctions = new Set(
        validBids
          .filter((bid) => bid.auction_status === "live")
          .map((bid) => bid.auction_id)
      );

      const wonAuctions = new Set(
        validBids
          .filter(
            (bid) =>
              bid.auction_status === "ended" &&
              bid.winner_id !== null &&
              bid.winner_id !== undefined &&
              Number(bid.winner_id) === Number(bid.bidder_id)
          )
          .map((bid) => bid.auction_id)
      );

      setStats({
        totalBids: validBids.length,
        auctionsWon: wonAuctions.size,
        activeBids: liveAuctions.size,
        auctionsEntered: auctionsEntered.size,
      });
    } catch (err) {
      console.error("Profile error:", err);

      setError(
        err.response?.data?.message ||
          err.message ||
          "Failed to load profile."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const statsCards = [
    {
      title: "Total Bids",
      value: stats.totalBids,
      icon: Gavel,
      color: "text-blue-400",
    },
    {
      title: "Auctions Won",
      value: stats.auctionsWon,
      icon: Trophy,
      color: "text-green-400",
    },
    {
      title: "Active Bids",
      value: stats.activeBids,
      icon: Target,
      color: "text-yellow-400",
    },
    {
      title: "Auctions Entered",
      value: stats.auctionsEntered,
      icon: Star,
      color: "text-purple-400",
    },
  ];

  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading profile...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center text-white p-10">
        <p className="text-red-400 mb-4">{error}</p>

        <button
          onClick={loadProfile}
          className="rounded-lg bg-purple-600 px-5 py-3"
        >
          Try Again
        </button>
      </div>
    );
  }

  const initial = userProfile.name.charAt(0).toUpperCase() || "U";

  return (
    <div className="space-y-8 text-white">

      {/* Page Heading */}
      <div>
        <h1 className="text-3xl font-bold">My Profile</h1>
        <p className="mt-2 text-gray-400">
          View your account details and bidding activity.
        </p>
      </div>

      {/* Profile Card */}
      <div className="rounded-2xl border border-white/10 bg-[#151525] p-6 md:p-8">
        <div className="flex flex-col items-center gap-5 sm:flex-row">

          {userProfile.profileImage && !avatarError ? (
            <img
              src={getImageUrl(userProfile.profileImage)}
              alt={userProfile.name}
              onError={() => setAvatarError(true)}
              className="h-28 w-28 rounded-full border-4 border-purple-500 object-cover"
            />
          ) : (
            <div className="h-28 w-28 shrink-0 rounded-full border-4 border-purple-500 bg-purple-600/30 text-purple-300 flex items-center justify-center text-4xl font-bold">
              {initial}
            </div>
          )}

          <div className="text-center sm:text-left">
            <h2 className="text-2xl font-bold">
              {userProfile.name}
            </h2>

            <p className="mt-1 text-gray-400">
              {userProfile.email}
            </p>

            <div className="mt-3 inline-flex items-center gap-2 rounded-full bg-purple-500/10 px-4 py-2 text-sm text-purple-400">
              <Star size={16} />
              {userProfile.role === "admin" ? "Admin" : "Member"}
            </div>
          </div>
        </div>
      </div>

      {/* Bidding Statistics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        {statsCards.map((stat) => {
          const Icon = stat.icon;

          return (
            <div
              key={stat.title}
              className="rounded-2xl border border-white/10 bg-[#151525] p-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-gray-400">{stat.title}</p>

                <Icon className={stat.color} size={23} />
              </div>

              <h3 className={`mt-4 text-2xl font-bold ${stat.color}`}>
                {stat.value}
              </h3>
            </div>
          );
        })}

      </div>

      {/* Personal Information */}
      <div className="rounded-2xl border border-white/10 bg-[#151525] p-6">

        <div className="mb-6">
          <h2 className="text-xl font-bold">
            Personal Information
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">

          <div className="flex items-center gap-3">
            <User className="text-purple-400" />

            <div>
              <p className="text-sm text-gray-400">Full Name</p>
              <p className="font-medium">{userProfile.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Mail className="text-purple-400" />

            <div>
              <p className="text-sm text-gray-400">Email Address</p>
              <p className="font-medium">{userProfile.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Phone className="text-purple-400" />

            <div>
              <p className="text-sm text-gray-400">Phone Number</p>
              <p className="font-medium">
                {userProfile.phone || "Not provided"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Calendar className="text-purple-400" />

            <div>
              <p className="text-sm text-gray-400">Joined BidHub</p>
              <p className="font-medium">
                {userProfile.joinedDate || "Not available"}
              </p>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}

export default Profile;