
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { HubConnection } from "@microsoft/signalr";

import { getMyNotifications, getUnreadNotificationCount, markNotificationAsRead } from "../../services/notificationService";

import { createNotificationHubConnection } from "../../services/notificationHubService";
import { useAuth } from "../../context/AuthContext";

import type { Notification } from "../../types/notification";
import { formatDate } from "../../utils/dateUtils";

import "./NotificationBell.css";

function NotificationBell() {
  const { auth, isAuthenticated } = useAuth();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Fetch notifications and unread count
  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const [notificationsResponse, countResponse] = await Promise.all([
        getMyNotifications(),
        getUnreadNotificationCount()
      ]);

      if (!notificationsResponse.success || !countResponse.success) {
        throw new Error("Unable to load notifications.");
      }

      setNotifications(notificationsResponse.data);
      setUnreadCount(countResponse.data.unreadCount);
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : err instanceof Error
          ? err.message
          : null;

      setError(message || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated || !auth?.accessToken) {
      setNotifications([]);
      setUnreadCount(0);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    let connection: HubConnection | null = null;

    const initializeNotifications = async () => {
      await fetchNotifications();

      if (controller.signal.aborted) return;

      try {
        connection = await createNotificationHubConnection(
          auth.accessToken,
          notification => {
            if (controller.signal.aborted) return;

            setNotifications(previous => {
              if (previous.some(item => item.id === notification.id)) {
                return previous;
              }

              return [notification, ...previous];
            });

            if (!notification.isRead) {
              setUnreadCount(previous => previous + 1);
            }
          },
          controller.signal
        );
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("SignalR connection failed:", error);
        }
      }
    };

    initializeNotifications();

    return () => {
      controller.abort();

      if (connection) {
        void connection.stop();
      }
    };
  }, [isAuthenticated, auth?.accessToken]);


  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  // Mark individual notification as read
  const markAsRead = async (notification: Notification) => {
    if (notification.isRead) return;

    try {
      await markNotificationAsRead(notification.id);

      setNotifications(previous =>
        previous.map(item =>
          item.id === notification.id
            ? { ...item, isRead: true }
            : item
        )
      );

      setUnreadCount(previous => Math.max(0, previous - 1));
    } catch (err) {
      const message = axios.isAxiosError(err)
        ? err.response?.data?.message
        : err instanceof Error
          ? err.message
          : null;

      setError(message || "Unable to mark notification as read.");
    }
  };

  return (
    <div className="notification-container" ref={dropdownRef}>
      <button
        className="notification-trigger"
        onClick={() => setIsOpen(previous => !previous)}
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <span className="notification-icon">♧</span>

        {unreadCount > 0 && (
          <span className="notification-badge">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-dropdown">
          <div className="notification-header">
            <div>
              <h3>Notifications</h3>
              <span>{unreadCount} unread</span>
            </div>
          </div>

          <div className="notification-list">
            {loading ? (
              <div className="notification-empty">
                <p>Loading notifications...</p>
              </div>
            ) : error ? (
              <div className="notification-empty">
                <p>{error}</p>
                <button onClick={fetchNotifications}>Try again</button>
              </div>
            ) : notifications.length === 0 ? (
              <div className="notification-empty">
                <p>You're all caught up!</p>
              </div>
            ) : (
              notifications.map(notification => (
                <div
                  key={notification.id}
                  className={`notification-item ${!notification.isRead ? "unread" : ""
                    }`}
                  onClick={() => markAsRead(notification)}
                >
                  <div className="notification-dot" />

                  <div className="notification-details">
                    <h4>{notification.title}</h4>
                    <p>{notification.message}</p>
                    <span>{formatDate(notification.createdAtUtc)}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="notification-footer">
            <button onClick={() => setIsOpen(false)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
