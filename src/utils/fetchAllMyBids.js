import api from "../api/axios";

// Loads every bid of the logged-in user (the backend sends them in pages of up to 100)
export const fetchAllMyBids = async () => {
  const allBids = [];
  let page = 1;

  while (page <= 20) {
    const response = await api.get("/bids/my-bids", {
      params: { page, limit: 100 },
    });

    const data = response.data?.data;

    if (!Array.isArray(data?.bids)) {
      throw new Error("Invalid bids response from server.");
    }

    allBids.push(...data.bids);

    if (!data.pagination?.hasMore) break;

    page = data.pagination.nextPage || page + 1;
  }

  return allBids;
};