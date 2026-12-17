import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { RequireAuth, RequireAdmin } from "./components/ProtectedRoute";

import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";

import Home from "./pages/Home";
import Auctions from "./pages/Auctions";
import AuctionDetails from "./pages/AuctionDetails";
import MyBids from "./pages/MyBids";
import BiddingHistory from "./pages/BiddingHistory";
import Leaderboard from "./pages/Leaderboard";
import Profile from "./pages/Profile";
import Notifications from "./pages/Notifications";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import MyOrders from "./pages/MyOrders";
import Addresses from "./pages/Addresses";


import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminAuctions from "./pages/admin/AdminAuctions";
import AddAuction from "./pages/admin/AddAuction";
import EditAuction from "./pages/admin/EditAuction";
import AdminOrders from "./pages/admin/AdminOrders";

// Dashboard Layout
function DashboardLayout() {
  return (
    <div className="min-h-screen bg-[#0b0b16]">
      <Navbar />

      <div className="flex">
        <Sidebar />

        <main className="flex-1 min-w-0 p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

// Main App
function App() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <BrowserRouter>
          <Routes>

            {/* Authentication Pages - Separate Layout */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />

            {/* Dashboard Pages - Shared Layout */}
            <Route element={<DashboardLayout />}>

              {/* Public pages */}
              <Route path="/" element={<Home />} />
              <Route path="/auctions" element={<Auctions />} />
              <Route path="/auction/:id" element={<AuctionDetails />} />
              <Route path="/leaderboard" element={<Leaderboard />} />

              {/* Logged-in users only */}
              <Route element={<RequireAuth />}>
                <Route path="/my-bids" element={<MyBids />} />
                <Route path="/history" element={<BiddingHistory />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/orders" element={<MyOrders />} />
                <Route path="/addresses" element={<Addresses />} />
              </Route>

              {/* Admins only */}
              <Route element={<RequireAdmin />}>
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/admin/auctions" element={<AdminAuctions />} />
                <Route path="/admin/auctions/new" element={<AddAuction />} />
                <Route path="/admin/auctions/:id/edit" element={<EditAuction />} />
                                <Route path="/admin/orders" element={<AdminOrders />} />
              </Route>

            </Route>

          </Routes>
        </BrowserRouter>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;