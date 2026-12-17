import { useState } from "react";
import {
  Gavel,
  Radio,
  History,
  UserRound,
  LayoutDashboard,
  LogOut,
  Bell,
  Package,
  Menu,
  X,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";

function Navbar() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isLoggedIn, isAdmin, logout } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const closeMenu = () => setIsMenuOpen(false);

  const handleLogout = () => {
    logout();
    closeMenu();
    navigate("/login");
  };

  const initial = user?.name?.charAt(0).toUpperCase() || "U";
  const badgeText = unreadCount > 99 ? "99+" : unreadCount;

  const links = [
    { to: "/auctions", label: "Live Auctions", icon: Radio, show: true },
    { to: "/my-bids", label: "My Bids", icon: Gavel, show: isLoggedIn },
    { to: "/orders", label: "My Orders", icon: Package, show: isLoggedIn },
    { to: "/history", label: "History", icon: History, show: isLoggedIn },
    { to: "/profile", label: "Profile", icon: UserRound, show: isLoggedIn },
    { to: "/admin", label: "Admin", icon: LayoutDashboard, show: isAdmin },
  ].filter((link) => link.show);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2 ${
      isActive ? "text-purple-400" : "text-gray-300 hover:text-purple-400"
    }`;

  return (
    <nav className="sticky top-0 z-[100] w-full bg-[#0e0e1b] border-b border-white/10">

      <div className="min-h-20 flex items-center justify-between px-4 md:px-8">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-3">
          <Gavel size={36} className="text-purple-500" />

          <h1 className="text-2xl md:text-3xl font-bold text-white">
            Bid<span className="text-purple-500">Hub</span>
          </h1>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden lg:flex items-center gap-8">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass}>
              <Icon size={20} />
              {label}
            </NavLink>
          ))}
        </div>

        {/* Desktop: user area */}
        {isLoggedIn ? (
          <div className="hidden sm:flex items-center gap-4">

            {/* Notification bell */}
            <Link
              to="/notifications"
              aria-label={`Notifications${
                unreadCount > 0 ? ` (${unreadCount} unread)` : ""
              }`}
              title="Notifications"
              className="relative text-gray-300 hover:text-purple-400"
            >
              <Bell size={22} />

              {unreadCount > 0 && (
                <span className="absolute -top-2 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-[11px] font-bold text-white flex items-center justify-center">
                  {badgeText}
                </span>
              )}
            </Link>

            <Link to="/profile" className="flex items-center gap-3 text-white">
              <div className="w-11 h-11 rounded-full bg-indigo-950 flex items-center justify-center text-xl font-semibold">
                {initial}
              </div>

              <span>{user?.name}</span>
            </Link>

            <button
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="text-gray-300 hover:text-red-400"
            >
              <LogOut size={20} />
            </button>
          </div>
        ) : (
          <div className="hidden sm:flex items-center gap-3">
            <Link
              to="/login"
              className="text-gray-300 hover:text-white px-4 py-2"
            >
              Login
            </Link>

            <Link
              to="/signup"
              className="bg-purple-600 hover:bg-purple-500 text-white px-5 py-2 rounded-xl font-semibold transition"
            >
              Sign Up
            </Link>
          </div>
        )}

        {/* Mobile Menu Button */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="lg:hidden relative text-white p-2"
          aria-label="Toggle navigation menu"
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={28} /> : <Menu size={28} />}

          {!isMenuOpen && isLoggedIn && unreadCount > 0 && (
            <span className="absolute top-1 right-1 h-3 w-3 rounded-full bg-red-500" />
          )}
        </button>

      </div>

      {/* Mobile Navigation */}
      {isMenuOpen && (
        <div className="lg:hidden border-t border-white/10 bg-[#0e0e1b] p-5">

          <div className="flex flex-col gap-5">

            {links.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                onClick={closeMenu}
                className={linkClass}
              >
                <Icon size={20} />
                {label}
              </NavLink>
            ))}

            {isLoggedIn && (
              <NavLink
                to="/notifications"
                onClick={closeMenu}
                className={linkClass}
              >
                <Bell size={20} />
                Notifications
                {unreadCount > 0 && (
                  <span className="ml-1 min-w-[20px] h-5 px-1 rounded-full bg-red-500 text-xs font-bold text-white flex items-center justify-center">
                    {badgeText}
                  </span>
                )}
              </NavLink>
            )}

            {isLoggedIn ? (
              <button
                onClick={handleLogout}
                className="flex items-center gap-2 text-gray-300 hover:text-red-400"
              >
                <LogOut size={20} />
                Log out ({user?.name})
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={closeMenu}
                  className="text-gray-300 hover:text-purple-400"
                >
                  Login
                </Link>

                <Link
                  to="/signup"
                  onClick={closeMenu}
                  className="text-purple-400 font-semibold"
                >
                  Sign Up
                </Link>
              </>
            )}

          </div>
        </div>
      )}

    </nav>
  );
}

export default Navbar;