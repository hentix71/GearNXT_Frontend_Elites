import { useCallback, useEffect, useState } from "react";
import { getUnreadNotificationCount } from "../services/notificationService";
import { subscribeNotificationUpdates } from "../services/notificationEvents";

const POLL_INTERVAL_MS = 30_000;

export function useNotificationCount(enabled) {
  const [unreadCount, setUnreadCount] = useState(0);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setUnreadCount(0);
      return;
    }

    try {
      const count = await getUnreadNotificationCount();
      setUnreadCount(count);
    } catch {
      setUnreadCount(0);
    }
  }, [enabled]);

  useEffect(() => {
    refresh();

    if (!enabled) {
      return undefined;
    }

    const intervalId = window.setInterval(refresh, POLL_INTERVAL_MS);
    const onFocus = () => refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        refresh();
      }
    };

    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    const unsubscribe = subscribeNotificationUpdates(refresh);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
      unsubscribe();
    };
  }, [enabled, refresh]);

  return { unreadCount, refresh };
}
