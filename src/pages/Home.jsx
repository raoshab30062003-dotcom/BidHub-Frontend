import LiveAuction from "../components/LiveAuction";
import TopBidders from "../components/TopBidders";

function Home() {
  return (
    <div className="w-full min-w-0 space-y-6 sm:space-y-8">
      <LiveAuction />
      <TopBidders />
    </div>
  );
}

export default Home;