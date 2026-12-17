import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
} from "react";
import api from "../api/axios";
import { useAuth } from "./AuthContext";

const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { isLoggedIn } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // silent = background refresh (no loading screen, no error message)
  const refresh = useCallback(async (silent = true) => {
    if (!silent) setLoading(true);

    try {
      const response = await api.get("/notifications");
      const list = response.data.data;

      setNotifications(Array.isArray(list) ? list : []);
      setError("");
    } catch (err) {
      if (!silent) {
        setError(
          err.response?.data?.message || "Unable to load notifications."
        );
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  // Load when logged in, then refresh every 30 seconds
  useEffect(() => {
    if (!isLoggedIn) {
      setNotifications([]);
      setLoading(false);
      return;
    }

    refresh(false);

    const timer = setInterval(() => refresh(true), 30000);

    return () => clearInterval(timer);
  }, [isLoggedIn, refresh]);

  const markRead = async (id) => {
    const target = notifications.find((item) => item.id === id);

    if (!target || target.is_read) return;

    setNotifications((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, is_read: 1 } : item
      )
    );

    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      refresh(true);
    }
  };

  const markAllRead = async () => {
    setNotifications((previous) =>
      previous.map((item) => ({ ...item, is_read: 1 }))
    );

    try {
      await api.patch("/notifications/read-all");
    } catch {
      refresh(true);
    }
  };

  const remove = async (id) => {
    setNotifications((previous) =>
      previous.filter((item) => item.id !== id)
    );

    try {
      await api.delete(`/notifications/${id}`);
    } catch {
      refresh(true);
    }
  };

  const unreadCount = notifications.filter((item) => !item.is_read).length;

  const value = {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markRead,
    markAllRead,
    remove,
  };

  return (
    <NotificationContext.Provider value={value}>
      {children}
    </NotificationContext.Provider>
  );
}

export const useNotifications = () => {
  const context = useContext(NotificationContext);

  if (!context) {
    throw new Error(
      "useNotifications must be used inside NotificationProvider"
    );
  }

  return context;
};