import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Attach the token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");

  if (token && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

// Log out if the token is expired/invalid or the account is blocked
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const message = error.response?.data?.message || "";
    const isLoginRequest = error.config?.url?.includes("/users/login");
    const hasToken = Boolean(localStorage.getItem("token"));

    const mustLogout =
      hasToken &&
      !isLoginRequest &&
      (status === 401 || (status === 403 && /blocked/i.test(message)));

    if (mustLogout) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new Event("auth:logout"));
    }

    return Promise.reject(error);
  }
);

export default api;