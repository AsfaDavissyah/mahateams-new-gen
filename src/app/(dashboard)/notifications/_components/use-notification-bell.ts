"use client";

import { useState, useEffect, useRef, useCallback, useTransition } from "react";
import {
  getUnreadBellStateAction,
  markNotificationReadAction,
  markAllNotificationsReadAction,
} from "../actions";

const REFRESH_COOLDOWN_MS = 300_000;

export type NotificationBellItem = {
  id: string;
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
};

export function useNotificationBell(
  initialNotifications: NotificationBellItem[],
  initialUnreadCount: number
) {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [notifications, setNotifications] = useState<NotificationBellItem[]>(initialNotifications);
  const [prevInitial, setPrevInitial] = useState({
    notifications: initialNotifications,
    unreadCount: initialUnreadCount,
  });
  const [isPending, startTransition] = useTransition();
  const [pendingTarget, setPendingTarget] = useState<string | null>(null);
  const lastFetchedAtRef = useRef(0);
  const inFlightRef = useRef(false);

  if (
    prevInitial.notifications !== initialNotifications ||
    prevInitial.unreadCount !== initialUnreadCount
  ) {
    setPrevInitial({ notifications: initialNotifications, unreadCount: initialUnreadCount });
    setNotifications(initialNotifications);
    setUnreadCount(initialUnreadCount);
  }

  const refreshBellState = useCallback(async (force = false) => {
    const now = Date.now();
    if (!force && now - lastFetchedAtRef.current < REFRESH_COOLDOWN_MS) {
      return;
    }
    if (inFlightRef.current) {
      return;
    }
    inFlightRef.current = true;
    try {
      const state = await getUnreadBellStateAction();
      lastFetchedAtRef.current = Date.now();
      setUnreadCount(state.unreadCount);
      setNotifications(state.unreadNotifications);
    } catch {
      // Ignore transient network/polling errors
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  // Avoid background interval polling; refresh only when tab resumes after 5m cooldown or popover opens
  useEffect(() => {
    lastFetchedAtRef.current = Date.now();

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshBellState();
      }
    };

    const handleFocus = () => {
      if (document.visibilityState === "visible") {
        void refreshBellState();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [refreshBellState]);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (nextOpen) {
      void refreshBellState(true);
    }
  }

  function handleMarkRead(id: string) {
    setPendingTarget(id);
    startTransition(async () => {
      try {
        await markNotificationReadAction(id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, readAt: new Date().toISOString() } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // Handled by UI state
      } finally {
        setPendingTarget(null);
      }
    });
  }

  function handleMarkAllRead() {
    setPendingTarget("all");
    startTransition(async () => {
      try {
        await markAllNotificationsReadAction();
        setNotifications((prev) => prev.map((n) => ({ ...n, readAt: new Date().toISOString() })));
        setUnreadCount(0);
      } catch {
        // Handled by UI state
      } finally {
        setPendingTarget(null);
      }
    });
  }

  return {
    open,
    unreadCount,
    notifications,
    isPending,
    pendingTarget,
    handleOpenChange,
    handleMarkRead,
    handleMarkAllRead,
  };
}
