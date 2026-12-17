import api from "../api/axios";

// Backend address, taken from your axios baseURL (e.g. http://localhost:5000)
const backendOrigin = new URL(
  api.defaults.baseURL || "http://localhost:5000",
  window.location.origin
).origin;

export const getImageUrl = (path) => {
  if (!path) return null;

  // Full URLs and data URLs are used as they are
  if (/^(https?:)?\/\//i.test(path) || path.startsWith("data:")) {
    return path;
  }

  return `${backendOrigin}${path.startsWith("/") ? "" : "/"}${path}`;
};