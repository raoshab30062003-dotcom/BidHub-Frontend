import { useAuth } from "../context/AuthContext";
import { useState } from "react";
import {
  House,
  Tag,
  Trophy,
  CircleHelp,
  Crown,
  ArrowRight,
  Menu,
  X,
  LayoutDashboard,
  ListChecks,
  CirclePlus,
  ClipboardList,
} from "lucide-react";
import { Link } from "react-router-dom";

function Sidebar() {
  const { isAdmin } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <>
      {/* Mobile Sidebar Toggle */}
      <button
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="lg:hidden fixed top-[96px] right-4 z-[60] bg-purple-600 hover:bg-purple-500 text-white p-2 rounded-lg shadow-lg transition"
        aria-label="Toggle sidebar"
        aria-expanded={isSidebarOpen}
      >
        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile Background Overlay */}
      {isSidebarOpen && (
        <div
          onClick={closeSidebar}
          className="lg:hidden fixed inset-0 top-20 z-40 bg-black/60"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed lg:sticky top-20 left-0 z-50
          w-56 h-[calc(100vh-80px)]
          bg-[#111120] border-r border-white/10
          flex flex-col justify-between
          transition-transform duration-300
          ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0
        `}
      >
        {/* Sidebar Navigation */}
        <div className="pt-8">

          <Link
            to="/"
            onClick={closeSidebar}
            className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
          >
            <House size={24} />
            Home
          </Link>

          <Link
            to="/auctions"
            onClick={closeSidebar}
            className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
          >
            <Tag size={24} />
            Auctions
          </Link>

          <Link
            to="/leaderboard"
            onClick={closeSidebar}
            className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
          >
            <Trophy size={24} />
            Leaderboard
          </Link>

          <Link
            to="/history"
            onClick={closeSidebar}
            className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
          >
            <CircleHelp size={24} />
            Help / History
          </Link>

                    {isAdmin && (
            <>
              <p className="px-7 pt-6 pb-2 text-xs uppercase tracking-wider text-gray-500">
                Admin
              </p>

              <Link
                to="/admin"
                onClick={closeSidebar}
                className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
              >
                <LayoutDashboard size={24} />
                Dashboard
              </Link>

              <Link
                to="/admin/auctions"
                onClick={closeSidebar}
                className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
              >
                <ListChecks size={24} />
                Manage Auctions
              </Link>
                            <Link
                to="/admin/orders"
                onClick={closeSidebar}
                className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
              >
                <ClipboardList size={24} />
                Orders
              </Link>

              <Link
                to="/admin/auctions/new"
                onClick={closeSidebar}
                className="w-full flex items-center gap-4 px-7 py-4 text-gray-300 hover:bg-purple-900/30 hover:text-purple-400 transition"
              >
                <CirclePlus size={24} />
                Add Auction
              </Link>
            </>
          )}

        </div>

        {/* Promotional Card */}
        <div className="p-4 m-4 rounded-xl border border-purple-700/40 bg-purple-900/20 text-center">

          <Crown size={35} className="text-yellow-400 mx-auto mb-3" />

          <h3 className="text-white font-semibold">
            Start Bidding
          </h3>

          <p className="text-gray-300 text-sm mt-2">
            Win Amazing Deals!
          </p>

          <Link
            to="/auctions"
            onClick={closeSidebar}
            className="w-full mt-5 bg-purple-600 hover:bg-purple-500 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition"
          >
            Explore Auctions
            <ArrowRight size={17} />
          </Link>

        </div>

      </aside>
    </>
  );
}

export default Sidebar;
