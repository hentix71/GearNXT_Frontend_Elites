import { useEffect, useMemo, useState } from "react";
import KpiCard from "../components/KpiCard";
import {
  clearAllNotifications,
  clearNotification,
  getNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "../services/notificationService";
import { emitNotificationUpdates } from "../services/notificationEvents";

function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  async function loadNotifications() {
    setLoading(true);
    setLoadError("");
    try {
      const items = await getNotifications();
      setNotifications(items);
      emitNotificationUpdates();
    } catch (err) {
      setNotifications([]);
      setLoadError(err.message || "Failed to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((notification) => !notification.read).length,
    [notifications],
  );

  async function handleMarkAllRead() {
    setActionError("");
    try {
      await markAllNotificationsRead();
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, read: true })),
      );
      emitNotificationUpdates();
    } catch (err) {
      setActionError(err.message || "Unable to mark all notifications as read.");
    }
  }

  async function handleClearAll() {
    setActionError("");
    try {
      await clearAllNotifications();
      setNotifications((current) =>
        current.map((notification) => ({ ...notification, read: true })),
      );
      emitNotificationUpdates();
    } catch (err) {
      setActionError(err.message || "Unable to clear notifications.");
    }
  }

  async function handleMarkRead(id) {
    setActionError("");
    try {
      await markNotificationRead(id);
      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id ? { ...notification, read: true } : notification,
        ),
      );
      emitNotificationUpdates();
    } catch (err) {
      setActionError(err.message || "Unable to update this notification.");
    }
  }

  async function handleClearOne(id) {
    setActionError("");
    try {
      await clearNotification(id);
      setNotifications((current) => current.filter((notification) => notification.id !== id));
      emitNotificationUpdates();
    } catch (err) {
      setActionError(err.message || "Unable to remove this notification.");
    }
  }

  return (
    <>
      <section className="page-header notification-hero surface-card">
        <div>
          <p className="eyebrow-text">Notifications</p>
          <h1>Alerts and updates</h1>
          <p className="muted-text">
            Keep track of low stock, credit reminders, and invoice updates.
          </p>
        </div>
        <div className="notification-toolbar">
          <button
            type="button"
            className="app-button app-button-secondary notification-toolbar-button"
            onClick={handleMarkAllRead}
            disabled={loading || notifications.length === 0}
          >
            Mark all as read
          </button>
          <button
            type="button"
            className="app-button app-button-secondary notification-toolbar-button"
            onClick={handleClearAll}
            disabled={loading || notifications.length === 0}
          >
            Clear all
          </button>
        </div>
      </section>

      <section className="kpi-grid notification-kpi-grid">
        <KpiCard title="Total Alerts" value={`${notifications.length}`} hint="Current notifications" />
        <KpiCard title="Unread" value={`${unreadCount}`} hint="Needs attention" />
        <KpiCard title="Read" value={`${notifications.length - unreadCount}`} hint="Already handled" />
        <KpiCard title="Status" value={loading ? "Loading" : "Live"} hint="From notification API" />
      </section>

      {loadError && (
        <section className="sync-banner sync-banner-warn">
          <p>{loadError}</p>
        </section>
      )}

      {actionError && <p className="auth-error notification-error">{actionError}</p>}

      <section className="notification-list">
        {loading ? (
          <article className="surface-card section-card">
            <p className="muted-text">Loading notifications…</p>
          </article>
        ) : notifications.length === 0 ? (
          <article className="surface-card section-card">
            <p className="muted-text">No notifications available.</p>
          </article>
        ) : (
          notifications.map((notification) => (
            <article
              key={notification.id}
              className={
                notification.read
                  ? "surface-card notification-card notification-card-read"
                  : "surface-card notification-card notification-card-unread"
              }
            >
              <div className="notification-card-main">
                <div>
                  <p className="notification-card-title">{notification.type}</p>
                  <p className="muted-text notification-card-message">{notification.message}</p>
                </div>
                <div className="notification-card-meta">
                  <span
                    className={
                      notification.read
                        ? "notification-pill notification-pill-read"
                        : "notification-pill notification-pill-unread"
                    }
                  >
                    {notification.read ? "Read" : "Unread"}
                  </span>
                  <span className="notification-time">{notification.time}</span>
                </div>
              </div>
              <div className="notification-card-actions">
                <button
                  type="button"
                  className="notification-action-button notification-action-primary"
                  onClick={() => handleMarkRead(notification.id)}
                  disabled={notification.read}
                >
                  Mark as read
                </button>
                <button
                  type="button"
                  className="notification-action-button notification-action-secondary"
                  onClick={() => handleClearOne(notification.id)}
                >
                  Clear
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </>
  );
}

export default NotificationsPage;
