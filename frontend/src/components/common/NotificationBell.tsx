
import { useEffect, useRef, useState } from "react";
import axios from "axios";
import { HubConnection } from "@microsoft/signalr";
import { Bell, BellRing, Check, Inbox } from "lucide-react";

import {
    getMyNotifications,
    getUnreadNotificationCount,
    markNotificationAsRead
} from "../../services/notificationService";

import { createNotificationHubConnection } from "../../services/notificationHubService";
import { useAuth } from "../../context/useAuth";

import type { Notification } from "../../types/notification";
import { formatDate } from "../../utils/dateUtils";
import { showError } from "../../utils/swal";

import "./NotificationBell.css";

function NotificationBell() {
    const { auth, isAuthenticated } = useAuth();

    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(true);

    const dropdownRef = useRef<HTMLDivElement>(null);

    // Fetch notifications and unread count
    const fetchNotifications = async () => {
        try {
            setLoading(true);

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

            showError("Unable to load notifications", message || "Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Initialize notification fetching and SignalR connection
    useEffect(() => {
        if (!isAuthenticated || !auth?.accessToken) {
            queueMicrotask(() => {
                setNotifications([]);
                setUnreadCount(0);
                setLoading(false);
            });
            return;
        }

        const controller = new AbortController();
        let connection: HubConnection | null = null;

        const initializeNotifications = async () => {
            await fetchNotifications();

            if (controller.signal.aborted) return;

            try {
                connection = await createNotificationHubConnection(auth.accessToken, notification => {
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
                    controller.signal,
                    async () => {
                        if (controller.signal.aborted) return;
                        console.log("Refreshing notifications after SignalR reconnection.");
                        await fetchNotifications();
                    }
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

            showError("Unable to update notification", message || "Please try again.");
        }
    };

    return (
        <div className="notification-container" ref={dropdownRef}>
            <button
                type="button"
                className={`notification-trigger ${unreadCount > 0 ? "has-unread" : ""}`}
                onClick={() => setIsOpen(previous => !previous)}
                aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
                aria-expanded={isOpen}
                aria-haspopup="true"
            >
                {unreadCount > 0
                    ? <BellRing size={19} />
                    : <Bell size={19} />
                }

                {unreadCount > 0 && (
                    <span className="notification-badge">
                        {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="notification-dropdown">
                    {/* Header */}
                    <div className="notification-header">
                        <div className="notification-heading">
                            <div className="notification-heading-icon">
                                <Bell size={17} />
                            </div>

                            <div>
                                <h3>Notifications</h3>
                                <span>
                                    {unreadCount} unread {unreadCount === 1 ? "message" : "messages"}
                                </span>
                            </div>
                        </div>

                        {unreadCount > 0 && (
                            <span className="notification-count-label">
                                {unreadCount > 9 ? "9+" : unreadCount} new
                            </span>
                        )}
                    </div>

                    {/* Notification list */}
                    <div className="notification-list">
                        {loading ? (
                            <div className="notification-empty">
                                <div className="notification-empty-icon">
                                    <BellRing size={22} />
                                </div>
                                <p>Loading notifications...</p>
                            </div>
                        ) : notifications.length === 0 ? (
                            <div className="notification-empty">
                                <div className="notification-empty-icon">
                                    <Inbox size={24} />
                                </div>
                                <h4>You're all caught up!</h4>
                                <p>New updates about your projects will appear here.</p>
                            </div>
                        ) : (
                            notifications.map(notification => (
                                <button
                                    type="button"
                                    key={notification.id}
                                    className={`notification-item ${!notification.isRead ? "unread" : ""}`}
                                    onClick={() => markAsRead(notification)}
                                    aria-label={`${notification.title}. ${notification.isRead ? "Read" : "Unread"}`}
                                >
                                    <div className="notification-item-indicator">
                                        <span className="notification-dot" />
                                    </div>

                                    <div className="notification-details">
                                        <div className="notification-title-row">
                                            <h4>{notification.title}</h4>

                                            {!notification.isRead && (
                                                <span className="notification-new-label">
                                                    New
                                                </span>
                                            )}
                                        </div>

                                        <p>{notification.message}</p>

                                        <div className="notification-time">
                                            <span>{formatDate(notification.createdAtUtc)}</span>

                                            {notification.isRead && (
                                                <span className="notification-read-status">
                                                    <Check size={12} />
                                                    Read
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>

                    {/* Footer */}
                    <div className="notification-footer">
                        <span>
                            {notifications.length} {notifications.length === 1 ? "notification" : "notifications"}
                        </span>

                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export default NotificationBell;
