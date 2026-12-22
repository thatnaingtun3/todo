"use client";

import { useEffect, useRef } from "react";
import type { Todo } from "@/lib/types";

const SEEN_KEY = "reminders-notified";

function loadSeen(): Record<string, true> {
  try {
    const raw = localStorage.getItem(SEEN_KEY);
    return raw ? (JSON.parse(raw) as Record<string, true>) : {};
  } catch {
    return {};
  }
}

function saveSeen(seen: Record<string, true>) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {
    // Ignore storage errors.
  }
}

/**
 * Checks due reminders while the app is open or installed as a PWA.
 * Shows a browser notification and asks the server to send any due SMS.
 */
export default function ReminderWatcher({
  todos,
  onRefresh,
}: {
  todos: Todo[];
  onRefresh: () => void;
}) {
  const todosRef = useRef(todos);
  const refreshRef = useRef(onRefresh);

  useEffect(() => {
    todosRef.current = todos;
  }, [todos]);

  useEffect(() => {
    refreshRef.current = onRefresh;
  }, [onRefresh]);

  useEffect(() => {
    async function check() {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      const seen = loadSeen();
      let seenChanged = false;

      if (typeof Notification !== "undefined" && Notification.permission === "granted") {
        for (const todo of todosRef.current) {
          if (todo.done || !todo.dueAt) continue;
          const time = new Date(todo.dueAt).getTime();
          if (Number.isNaN(time) || time > now) continue;
          const key = `${todo.id}:${todo.dueAt}`;
          if (seen[key]) continue;
          seen[key] = true;
          seenChanged = true;
          try {
            new Notification(`Reminder: ${todo.title}`, {
              body: todo.notes || "Task is due now.",
              tag: key,
            });
          } catch {
            // Some browsers block the constructor; ignore.
          }
        }
      }
      if (seenChanged) saveSeen(seen);

      try {
        const res = await fetch("/api/reminders/dispatch", { method: "POST" });
        if (res.ok) {
          const data = (await res.json()) as { sent?: number };
          if (data.sent && data.sent > 0) refreshRef.current();
        }
      } catch {
        // Offline: try again next tick.
      }
    }

    const timeout = window.setTimeout(check, 1500);
    const interval = window.setInterval(check, 30_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearTimeout(timeout);
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  return null;
}
