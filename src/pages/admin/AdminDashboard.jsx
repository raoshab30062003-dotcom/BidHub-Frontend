import DashboardStats from "../../components/DashboardStats";
import AuctionChart from "../../components/AuctionChart";
import RecentBidders from "../../components/RecentBidders";
import TopBidders from "../../components/TopBidders";

function AdminDashboard() {
  return (
    <div className="w-full min-w-0 space-y-6 sm:space-y-8">

      <DashboardStats />

      <AuctionChart />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-6 min-w-0">
        <RecentBidders />
        <TopBidders />
      </div>

    </div>
  );
}

export default AdminDashboard;