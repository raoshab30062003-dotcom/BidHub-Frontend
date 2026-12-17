import { useCallback, useEffect, useState } from "react";
import { Search, X } from "lucide-react";
import api from "../../api/axios";

const TABS = [
  { label: "Needs action", value: "awaiting_confirmation" },
  { label: "Payment due", value: "payment_pending" },
  { label: "Paid", value: "confirmed" },
  { label: "Processing", value: "processing" },
  { label: "Completed", value: "completed" },
  { label: "Expired", value: "payment_expired" },
  { label: "All", value: "all" },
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

const PAYMENT_STATUS = {
  pending: { label: "Awaiting confirmation", className: "text-yellow-400" },
  processing: { label: "Awaiting confirmation", className: "text-yellow-400" },
  success: { label: "Paid", className: "text-green-400" },
  failed: { label: "Failed", className: "text-red-400" },
  refunded: { label: "Refunded", className: "text-gray-400" },
};

const METHOD_LABELS = {
  upi: "UPI",
  card: "Card",
  net_banking: "Net Banking",
  wallet: "Wallet",
  other: "Other",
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
  value
    ? new Date(value).toLocaleString("en-IN", {
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";

const formatAmount = (value) =>
  `₹${Number(value).toLocaleString("en-IN")}`;

// A payment request is waiting for the admin
const isAwaiting = (order) =>
  order.status === "payment_pending" &&
  ["pending", "processing"].includes(order.payment_status);

const inputClass =
  "w-full bg-[#0b0b16] border border-gray-700 rounded-lg p-3 text-white outline-none focus:border-purple-500";

function Modal({ title, onClose, children }) {
  return (
    <div className="fixed inset-0 z-[200] bg-black/70 flex items-center justify-center p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-[#17172a] border border-white/10 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-xl font-bold">{title}</h2>

          <button
            onClick={onClose}
            aria-label="Close"
            className="text-gray-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}

function InfoRow({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-2 border-b border-gray-800 text-sm">
      <span className="text-gray-400 shrink-0">{label}</span>
      <span className="text-right break-words">{children}</span>
    </div>
  );
}

function AdminOrders() {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState(null);

  const [tab, setTab] = useState("awaiting_confirmation");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Dialog: { type: "confirm" | "reject" | "details", order }
  const [dialog, setDialog] = useState(null);
  const [transactionId, setTransactionId] = useState("");
  const [reason, setReason] = useState("");
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState("");

  // silent = background refresh (no loading text, no error message)
  const fetchOrders = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);

        const response = await api.get("/admin/orders", {
          params: {
            page,
            limit: 10,
            ...(tab !== "all" && { status: tab }),
            ...(query && { search: query }),
          },
        });

        setOrders(response.data.orders || []);
        setPagination(response.data.pagination || null);
        setError("");
      } catch (err) {
        console.error("Admin orders error:", err);

        if (!silent) {
          setError(err.response?.data?.message || "Unable to load orders.");
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [page, tab, query]
  );

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Refresh every 30 seconds so new payment requests appear
  useEffect(() => {
    const timer = setInterval(() => fetchOrders(true), 30000);

    return () => clearInterval(timer);
  }, [fetchOrders]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  };

  const openDialog = (type, order) => {
    setDialog({ type, order });
    setTransactionId("");
    setReason("");
    setDialogError("");
  };

  const closeDialog = () => {
    if (!dialogBusy) setDialog(null);
  };

  const submitConfirm = async () => {
    try {
      setDialogBusy(true);
      setDialogError("");

      await api.patch(`/admin/orders/${dialog.order.id}/payment/confirm`, {
        transactionId: transactionId.trim(),
      });

      setNotice(`Payment confirmed for order #${dialog.order.id}.`);
      setDialog(null);
      await fetchOrders(true);
    } catch (err) {
      setDialogError(
        err.response?.data?.message || "Unable to confirm the payment."
      );
    } finally {
      setDialogBusy(false);
    }
  };

  const submitReject = async () => {
    if (!reason.trim()) {
      setDialogError("Please write a reason for the customer.");
      return;
    }

    try {
      setDialogBusy(true);
      setDialogError("");

      await api.patch(`/admin/orders/${dialog.order.id}/payment/reject`, {
        reason: reason.trim(),
      });

      setNotice(`Payment rejected for order #${dialog.order.id}.`);
      setDialog(null);
      await fetchOrders(true);
    } catch (err) {
      setDialogError(
        err.response?.data?.message || "Unable to reject the payment."
      );
    } finally {
      setDialogBusy(false);
    }
  };

  const buttonClass =
    "px-3 py-1 rounded-lg text-xs font-semibold disabled:opacity-50 transition";

  const order = dialog?.order;

  return (
    <div className="text-white">

      {/* Heading */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Orders</h1>

          <p className="text-gray-400 mt-2">
            Confirm payments and follow every order.
          </p>
        </div>

        <button
          onClick={() => fetchOrders()}
          className="inline-flex items-center justify-center bg-[#17172a] border border-gray-700 hover:border-purple-500 px-4 py-2 rounded-xl text-sm transition"
        >
          Refresh
        </button>
      </div>

      {/* Messages */}
      {notice && (
        <p className="mt-6 text-sm text-green-400 bg-green-500/10 border border-green-500/20 rounded-lg p-3">
          {notice}
        </p>
      )}

      {error && (
        <p className="mt-6 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
          {error}
        </p>
      )}

      {/* Search and tabs */}
      <div className="mt-6 flex flex-col gap-4">

        <form
          onSubmit={handleSearch}
          className="flex items-center gap-3 bg-[#17172a] border border-gray-700 rounded-xl px-4"
        >
          <Search size={20} className="text-gray-400" />

          <input
            type="text"
            placeholder="Search by auction, winner name, email or order number..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-full bg-transparent py-3 outline-none text-white"
          />
        </form>

        <div className="flex gap-2 flex-wrap">
          {TABS.map((item) => (
            <button
              key={item.value}
              onClick={() => {
                setTab(item.value);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                tab === item.value
                  ? "bg-purple-600 text-white"
                  : "bg-[#17172a] text-gray-400 hover:text-white"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

      </div>

      {/* Table */}
      <div className="mt-6 bg-[#17172a] rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">

          <table className="w-full text-left min-w-[1000px]">

            <thead className="bg-[#202039] text-gray-400 text-sm">
              <tr>
                <th className="p-4">Order</th>
                <th className="p-4">Winner</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Order status</th>
                <th className="p-4">Payment</th>
                <th className="p-4">Shipment</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody>
              {orders.map((item) => {
                const status = ORDER_STATUS[item.status] || {
                  label: item.status,
                  className: "bg-gray-500/20 text-gray-400",
                };

                const payment = PAYMENT_STATUS[item.payment_status];

                return (
                  <tr
                    key={item.id}
                    className="border-t border-gray-800 hover:bg-[#202039] transition"
                  >
                    <td className="p-4">
                      <p className="font-semibold">{item.auction_title}</p>

                      <p className="text-xs text-gray-400 mt-1">
                        Order #{item.id} · {formatDateTime(item.created_at)}
                      </p>
                    </td>

                    <td className="p-4">
                      <p className="font-medium">{item.winner_name}</p>

                      <p className="text-xs text-gray-400 mt-1">
                        {item.winner_email}
                      </p>
                    </td>

                    <td className="p-4 text-green-400 font-semibold">
                      {formatAmount(item.winning_amount)}
                    </td>

                    <td className="p-4">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </td>

                    <td className="p-4 text-sm">
                      {payment ? (
                        <>
                          <p className={`font-medium ${payment.className}`}>
                            {payment.label}
                          </p>

                          <p className="text-xs text-gray-400 mt-1">
                            {METHOD_LABELS[item.payment_method] ||
                              item.payment_method}
                          </p>
                        </>
                      ) : (
                        <span className="text-gray-500">No payment yet</span>
                      )}
                    </td>

                    <td className="p-4 text-sm text-gray-300">
                      {item.shipment_status
                        ? SHIPMENT_LABELS[item.shipment_status] ||
                          item.shipment_status
                        : "Not shipped"}
                    </td>

                    <td className="p-4">
                      <div className="flex flex-wrap gap-2">

                        {isAwaiting(item) && (
                          <>
                            <button
                              onClick={() => openDialog("confirm", item)}
                              className={`${buttonClass} bg-green-600 hover:bg-green-500`}
                            >
                              Confirm payment
                            </button>

                            <button
                              onClick={() => openDialog("reject", item)}
                              className={`${buttonClass} bg-red-600/80 hover:bg-red-600`}
                            >
                              Reject
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => openDialog("details", item)}
                          className={`${buttonClass} bg-[#2a2a45] hover:bg-[#33335a]`}
                        >
                          Details
                        </button>

                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>

          </table>

          {loading && (
            <p className="text-gray-400 text-center p-6">Loading orders...</p>
          )}

          {!loading && orders.length === 0 && (
            <p className="text-gray-400 text-center p-6">
              {tab === "awaiting_confirmation"
                ? "No payments are waiting for confirmation."
                : "No orders found."}
            </p>
          )}

        </div>
      </div>

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm text-gray-400">
          <span>
            Page {pagination.currentPage} of {pagination.totalPages} (
            {pagination.totalOrders} orders)
          </span>

          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="px-4 py-2 rounded-lg bg-[#17172a] disabled:opacity-40 hover:text-white"
            >
              Previous
            </button>

            <button
              disabled={page >= pagination.totalPages}
              onClick={() => setPage(page + 1)}
              className="px-4 py-2 rounded-lg bg-[#17172a] disabled:opacity-40 hover:text-white"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* Confirm payment */}
      {dialog?.type === "confirm" && (
        <Modal title="Confirm payment" onClose={closeDialog}>
          <p className="text-gray-400 text-sm mt-2">
            Confirm only after you have received the money.
          </p>

          <div className="mt-4">
            <InfoRow label="Order">#{order.id} · {order.auction_title}</InfoRow>
            <InfoRow label="Winner">{order.winner_name}</InfoRow>
            <InfoRow label="Amount">{formatAmount(order.winning_amount)}</InfoRow>
            <InfoRow label="Method">
              {METHOD_LABELS[order.payment_method] || order.payment_method}
            </InfoRow>
          </div>

          <label className="block text-sm text-gray-300 mt-5 mb-2">
            Transaction / reference ID (optional)
          </label>

          <input
            value={transactionId}
            onChange={(e) => setTransactionId(e.target.value)}
            maxLength={255}
            placeholder="e.g. UPI reference number"
            className={inputClass}
          />

          {dialogError && (
            <p className="mt-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              {dialogError}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={closeDialog}
              disabled={dialogBusy}
              className="px-5 py-2 rounded-lg bg-[#2a2a45] hover:bg-[#33335a] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={submitConfirm}
              disabled={dialogBusy}
              className="px-5 py-2 rounded-lg bg-green-600 hover:bg-green-500 font-semibold disabled:opacity-50"
            >
              {dialogBusy ? "Confirming..." : "Confirm payment"}
            </button>
          </div>
        </Modal>
      )}

      {/* Reject payment */}
      {dialog?.type === "reject" && (
        <Modal title="Reject payment" onClose={closeDialog}>
          <p className="text-gray-400 text-sm mt-2">
            The customer is notified with your reason and can try again before
            the payment deadline.
          </p>

          <div className="mt-4">
            <InfoRow label="Order">#{order.id} · {order.auction_title}</InfoRow>
            <InfoRow label="Winner">{order.winner_name}</InfoRow>
            <InfoRow label="Amount">{formatAmount(order.winning_amount)}</InfoRow>
          </div>

          <label className="block text-sm text-gray-300 mt-5 mb-2">
            Reason
          </label>

          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            placeholder="e.g. We did not receive the money yet"
            className={inputClass}
          />

          {dialogError && (
            <p className="mt-4 text-sm text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3">
              {dialogError}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              onClick={closeDialog}
              disabled={dialogBusy}
              className="px-5 py-2 rounded-lg bg-[#2a2a45] hover:bg-[#33335a] disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              onClick={submitReject}
              disabled={dialogBusy}
              className="px-5 py-2 rounded-lg bg-red-600 hover:bg-red-500 font-semibold disabled:opacity-50"
            >
              {dialogBusy ? "Rejecting..." : "Reject payment"}
            </button>
          </div>
        </Modal>
      )}

      {/* Details */}
      {dialog?.type === "details" && (
        <Modal title={`Order #${order.id}`} onClose={closeDialog}>
          <div className="mt-4">
            <InfoRow label="Auction">{order.auction_title}</InfoRow>
            <InfoRow label="Winner">
              {order.winner_name} ({order.winner_email})
            </InfoRow>
            <InfoRow label="Amount">{formatAmount(order.winning_amount)}</InfoRow>
            <InfoRow label="Order status">
              {(ORDER_STATUS[order.status] || {}).label || order.status}
            </InfoRow>
            <InfoRow label="Payment deadline">
              {formatDateTime(order.payment_deadline)}
            </InfoRow>
            <InfoRow label="Payment">
              {PAYMENT_STATUS[order.payment_status]?.label || "No payment yet"}
              {order.payment_method
                ? ` · ${METHOD_LABELS[order.payment_method] || order.payment_method}`
                : ""}
            </InfoRow>
            <InfoRow label="Transaction ID">{order.transaction_id || "—"}</InfoRow>
            <InfoRow label="Paid at">{formatDateTime(order.paid_at)}</InfoRow>
            <InfoRow label="Shipment">
              {order.shipment_status
                ? SHIPMENT_LABELS[order.shipment_status] || order.shipment_status
                : "Not shipped"}
              {order.tracking_number ? ` · ${order.tracking_number}` : ""}
            </InfoRow>
          </div>

          <div className="mt-5 rounded-xl bg-[#0b0b16] border border-gray-800 p-4 text-sm">
            <p className="font-semibold mb-2">Delivery address</p>

            {order.address_id || order.shipping_full_name ? (
              <div className="text-gray-300">
                <p className="font-medium">{order.shipping_full_name}</p>
                <p>{order.shipping_address_line}</p>
                <p>
                  {order.shipping_city}, {order.shipping_state}{" "}
                  {order.shipping_postal_code}
                </p>
                <p>{order.shipping_country}</p>
                <p className="text-gray-400">Phone: {order.shipping_phone}</p>
              </div>
            ) : (
              <p className="text-gray-400">
                The winner has not chosen an address yet.
              </p>
            )}
          </div>

          <div className="mt-6 flex justify-end">
            <button
              onClick={closeDialog}
              className="px-5 py-2 rounded-lg bg-[#2a2a45] hover:bg-[#33335a]"
            >
              Close
            </button>
          </div>
        </Modal>
      )}

    </div>
  );
}

export default AdminOrders;