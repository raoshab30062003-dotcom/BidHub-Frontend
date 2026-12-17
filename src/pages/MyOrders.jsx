import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gavel, Package } from "lucide-react";
import api from "../api/axios";
import { getImageUrl } from "../utils/imageUrl";

const PAYMENT_METHODS = [
  { value: "upi", label: "UPI" },
  { value: "card", label: "Debit / Credit Card" },
  { value: "net_banking", label: "Net Banking" },
  { value: "wallet", label: "Wallet" },
  { value: "other", label: "Other" },
];

const ORDER_STATUS = {
  payment_pending: {
    label: "Payment due",
    className: "bg-yellow-500/20 text-yellow-400",
  },
  confirmed: { label: "Paid", className: "bg-green-500/20 text-green-400" },
  processing: { label: "Processing", className: "bg-blue-500/20 text-blue-400" },
  completed: { label: "Completed", className: "bg-green-500/20 text-green-400" },
  cancelled: { label: "Cancelled", className: "bg-gray-500/20 text-gray-400" },
  payment_expired: { label: "Expired", className: "bg-red-500/20 text-red-400" },
};

const SHIPMENT_LABELS = {
  pending: "Preparing",
  packed: "Packed",
  shipped: "Shipped",
  in_transit: "In transit",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  delivery_failed: "Delivery failed",
  returned: "Returned",
};

const formatDateTime = (value) =>
  new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  });

const formatTimeLeft = (ms) => {
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;

  return `${Math.max(minutes, 1)}m`;
};

const selectClass =
  "w-full bg-[#0b0b16] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-purple-500";

function OrderCard({ order, addresses, onChanged }) {
  const defaultAddress =
    addresses.find((address) => address.is_default) || addresses[0];

  const [addressId, setAddressId] = useState("");
  const [changingAddress, setChangingAddress] = useState(false);
  const [method, setMethod] = useState("upi");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const status = ORDER_STATUS[order.status] || {
    label: order.status,
    className: "bg-gray-500/20 text-gray-400",
  };

  const remaining = new Date(order.payment_deadline) - new Date();
  const deadlinePassed = remaining <= 0;

  const isPending = order.status === "payment_pending";
  const hasAddress = Boolean(order.address_id);
  const paymentSubmitted = ["pending", "processing"].includes(
    order.payment_status
  );

  const canChangeAddress = isPending && !deadlinePassed && !paymentSubmitted;
  const canPay = isPending && !deadlinePassed && hasAddress && !paymentSubmitted;

  // The address chosen in the drop-down (falls back to the default address)
  const chosenAddressId =
    addressId || (defaultAddress ? String(defaultAddress.id) : "");

  const saveAddress = async () => {
    try {
      setBusy("address");
      setError("");
      setMessage("");

      await api.patch(`/orders/${order.id}/address`, {
        addressId: Number(chosenAddressId),
      });

      setChangingAddress(false);
      setMessage("Delivery address saved.");
      await onChanged();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save the address.");
    } finally {
      setBusy("");
    }
  };

  const pay = async () => {
    try {
      setBusy("pay");
      setError("");
      setMessage("");

      await api.post(`/payments/${order.id}`, { paymentMethod: method });

      setMessage("Payment request sent. BidHub will confirm your payment.");
      await onChanged();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to start the payment.");
    } finally {
      setBusy("");
    }
  };

  const showAddressPicker =
    canChangeAddress && (!hasAddress || changingAddress);

  return (
    <div className="bg-[#17172a] border border-gray-800 rounded-2xl overflow-hidden">
      <div className="flex flex-col sm:flex-row">

        {/* Image */}
        <div className="sm:w-52 h-44 sm:h-auto bg-[#222238] flex items-center justify-center shrink-0 overflow-hidden">
          {order.image_url ? (
            <img
              src={getImageUrl(order.image_url)}
              alt={order.auction_title}
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="w-full h-full object-cover"
            />
          ) : (
            <Gavel size={50} className="text-purple-400" />
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0 p-5 space-y-4">

          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <Link
                to={`/auction/${order.auction_id}`}
                className="text-xl font-bold hover:text-purple-300 break-words"
              >
                {order.auction_title}
              </Link>

              <p className="text-gray-400 text-sm mt-1">
                Order #{order.id} · {formatDateTime(order.created_at)}
              </p>
            </div>

            <span
              className={`shrink-0 text-xs px-3 py-1 rounded-full font-semibold ${status.className}`}
            >
              {status.label}
            </span>
          </div>

          <div>
            <p className="text-gray-400 text-sm">Winning amount</p>

            <p className="text-2xl font-bold text-green-400">
              ₹{Number(order.winning_amount).toLocaleString("en-IN")}
            </p>
          </div>

          {/* Payment deadline */}
          {isPending && (
            <p
              className={`text-sm ${
                deadlinePassed ? "text-red-400" : "text-yellow-400"
              }`}
            >
              {deadlinePassed
                ? "The payment deadline has passed. This order will expire shortly."
                : `Pay within ${formatTimeLeft(remaining)} (by ${formatDateTime(
                    order.payment_deadline
                  )}).`}
            </p>
          )}

          {order.status === "payment_expired" && (
            <p className="text-sm text-red-400">
              The payment deadline was missed, so this order expired.
            </p>
          )}

          {/* Delivery address */}
          <div className="rounded-xl bg-[#0b0b16] border border-gray-800 p-4">
            <p className="text-sm font-semibold mb-2">Delivery address</p>

            {hasAddress && !showAddressPicker ? (
              <div className="text-sm text-gray-300">
                <p className="font-medium">{order.shipping_full_name}</p>
                <p>{order.shipping_address_line}</p>
                <p>
                  {order.shipping_city}, {order.shipping_state}{" "}
                  {order.shipping_postal_code}
                </p>
                <p>{order.shipping_country}</p>
                <p className="text-gray-400">Phone: {order.shipping_phone}</p>

                {canChangeAddress && (
                  <button
                    onClick={() => {
                      setAddressId(String(order.address_id));
                      setChangingAddress(true);
                    }}
                    className="mt-2 text-purple-400 hover:text-purple-300"
                  >
                    Change address
                  </button>
                )}
              </div>
            ) : showAddressPicker ? (
              addresses.length === 0 ? (
                <p className="text-sm text-gray-300">
                  You have no saved addresses.{" "}
                  <Link
                    to="/addresses"
                    className="text-purple-400 hover:text-purple-300"
                  >
                    Add an address
                  </Link>{" "}
                  first.
                </p>
              ) : (
                <div className="space-y-3">
                  <select
                    value={chosenAddressId}
                    onChange={(e) => setAddressId(e.target.value)}
                    className={selectClass}
                  >
                    {addresses.map((address) => (
                      <option key={address.id} value={address.id}>
                        {address.full_name}, {address.address_line},{" "}
                        {address.city} - {address.postal_code}
                      </option>
                    ))}
                  </select>

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      onClick={saveAddress}
                      disabled={busy === "address" || !chosenAddressId}
                      className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 px-4 py-2 rounded-lg text-sm font-semibold"
                    >
                      {busy === "address" ? "Saving..." : "Use this address"}
                    </button>

                    {changingAddress && (
                      <button
                        onClick={() => setChangingAddress(false)}
                        className="text-sm text-gray-400 hover:text-white"
                      >
                        Cancel
                      </button>
                    )}

                    <Link
                      to="/addresses"
                      className="text-sm text-purple-400 hover:text-purple-300"
                    >
                      Manage addresses
                    </Link>
                  </div>
                </div>
              )
            ) : (
              <p className="text-sm text-gray-400">No address was selected.</p>
            )}
          </div>

          {/* Payment */}
          {isPending && !deadlinePassed && (
            <div className="rounded-xl bg-[#0b0b16] border border-gray-800 p-4">
              <p className="text-sm font-semibold mb-2">Payment</p>

              {paymentSubmitted ? (
                <p className="text-sm text-yellow-400">
                  Payment request sent. BidHub will confirm it soon.
                </p>
              ) : !hasAddress ? (
                <p className="text-sm text-gray-400">
                  Choose a delivery address first.
                </p>
              ) : (
                <div className="space-y-3">
                  {order.payment_status === "failed" && (
                    <p className="text-sm text-red-400">
                      Your last payment attempt failed. You can try again.
                    </p>
                  )}

                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value)}
                    className={selectClass}
                  >
                    {PAYMENT_METHODS.map((item) => (
                      <option key={item.value} value={item.value}>
                        {item.label}
                      </option>
                    ))}
                  </select>

                  <button
                    onClick={pay}
                    disabled={!canPay || busy === "pay"}
                    className="w-full bg-green-600 hover:bg-green-700 disabled:opacity-50 py-3 rounded-lg font-semibold"
                  >
                    {busy === "pay"
                      ? "Please wait..."
                      : `Pay ₹${Number(order.winning_amount).toLocaleString("en-IN")}`}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Shipment */}
          {order.shipment_status && (
            <div className="rounded-xl bg-[#0b0b16] border border-gray-800 p-4 text-sm">
              <p className="font-semibold mb-2">Shipment</p>

              <p className="text-gray-300">
                Status:{" "}
                <span className="font-medium text-white">
                  {SHIPMENT_LABELS[order.shipment_status] ||
                    order.shipment_status}
                </span>
              </p>

              {order.courier_company && (
                <p className="text-gray-300">Courier: {order.courier_company}</p>
              )}

              {order.tracking_number && (
                <p className="text-gray-300">
                  Tracking number: {order.tracking_number}
                </p>
              )}

              {order.estimated_delivery_date && (
                <p className="text-gray-300">
                  Expected delivery:{" "}
                  {new Date(order.estimated_delivery_date).toLocaleDateString(
                    "en-IN",
                    { day: "numeric", month: "short", year: "numeric" }
                  )}
                </p>
              )}
            </div>
          )}

          {message && (
            <p className="text-sm text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
              {message}
            </p>
          )}

          {error && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              {error}
            </p>
          )}

        </div>
      </div>
    </div>
  );
}

function MyOrders() {
  const [orders, setOrders] = useState([]);
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // silent = background refresh (no loading screen, no error page)
  const load = useCallback(async (silent = false) => {
    try {
      const [ordersResponse, addressesResponse] = await Promise.all([
        api.get("/orders"),
        api.get("/addresses"),
      ]);

      setOrders(ordersResponse.data.orders || []);
      setAddresses(addressesResponse.data.addresses || []);
      setError("");
    } catch (err) {
      console.error("My orders error:", err);

      if (!silent) {
        setError(
          err.response?.data?.message || "Failed to load your orders."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Load now, then refresh every 30 seconds
  useEffect(() => {
    load();

    const timer = setInterval(() => load(true), 30000);

    return () => clearInterval(timer);
  }, [load]);

  if (loading) {
    return (
      <div className="text-white text-center p-10">
        Loading your orders...
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-white text-center p-10">
        <p className="text-red-400 mb-4">{error}</p>

        <button
          onClick={() => {
            setLoading(true);
            load();
          }}
          className="bg-purple-600 px-5 py-3 rounded-xl"
        >
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="text-white max-w-4xl">

      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">My Orders</h1>

          <p className="text-gray-400 mt-2">
            Pay for the auctions you won and follow your delivery.
          </p>
        </div>

        <Link
          to="/addresses"
          className="inline-flex items-center justify-center bg-[#17172a] border border-gray-700 hover:border-purple-500 px-4 py-2 rounded-xl text-sm transition"
        >
          Manage addresses
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="mt-8 bg-[#151526] border border-white/10 rounded-2xl p-12 text-center">
          <Package size={40} className="mx-auto text-gray-500" />

          <h2 className="text-xl font-bold mt-4">No orders yet</h2>

          <p className="text-gray-400 mt-2">
            When you win an auction, your order appears here.
          </p>

          <Link
            to="/auctions"
            className="inline-block mt-5 bg-purple-600 hover:bg-purple-500 px-5 py-3 rounded-xl font-semibold"
          >
            Browse auctions
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              addresses={addresses}
              onChanged={() => load(true)}
            />
          ))}
        </div>
      )}

    </div>
  );
}

export default MyOrders;