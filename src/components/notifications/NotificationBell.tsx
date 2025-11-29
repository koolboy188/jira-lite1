"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";

type Notification = {
  id: string;
  type: string;
  payload: any;
  created_at: string;
  read_at: string | null;
};

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadNotifications();
    // Poll for new notifications every 30 seconds
    const interval = setInterval(() => {
      void loadNotifications();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  async function loadNotifications() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    const { data } = await supabaseBrowserClient
      .from("notifications")
      .select("id, type, payload, created_at, read_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (data) {
      setNotifications(data as Notification[]);
      setUnreadCount(data.filter((n) => !n.read_at).length);
    }
    setLoading(false);
  }

  async function markAsRead(id: string) {
    await supabaseBrowserClient
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("id", id);

    void loadNotifications();
  }

  async function markAllAsRead() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    await supabaseBrowserClient
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("read_at", null);

    void loadNotifications();
  }

  function formatNotification(notif: Notification): string {
    const payload = notif.payload || {};
    switch (notif.type) {
      case "issue_assigned":
        return `You were assigned to issue: ${payload.issue_title || "Unknown"}`;
      case "comment_added":
        return `${payload.commenter_name || "Someone"} commented on issue: ${payload.issue_title || "Unknown"}`;
      case "due_date_approaching":
        return `Issue "${payload.issue_title || "Unknown"}" is due soon`;
      case "due_date_today":
        return `Issue "${payload.issue_title || "Unknown"}" is due today`;
      case "team_invite":
        return `You were invited to join team: ${payload.team_name || "Unknown"}`;
      case "role_changed":
        return `Your role in team "${payload.team_name || "Unknown"}" was changed to ${payload.new_role || "Unknown"}`;
      default:
        return "New notification";
    }
  }

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative rounded p-2 hover:bg-zinc-100"
      >
        <svg
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute right-0 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-red-600 text-xs text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setShowDropdown(false)}
          />
          <div className="absolute right-0 z-20 mt-2 w-80 rounded border bg-white shadow-lg">
            <div className="border-b p-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Notifications</h3>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllAsRead}
                    className="text-xs text-zinc-600 hover:text-zinc-900"
                  >
                    Mark all as read
                  </button>
                )}
              </div>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {loading ? (
                <div className="p-4 text-center text-sm text-zinc-600">
                  Loading...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-4 text-center text-sm text-zinc-600">
                  No notifications
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => {
                      if (!notif.read_at) markAsRead(notif.id);
                    }}
                    className={`border-b p-3 cursor-pointer hover:bg-zinc-50 ${
                      !notif.read_at ? "bg-blue-50" : ""
                    }`}
                  >
                    <p className="text-sm">{formatNotification(notif)}</p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {new Date(notif.created_at).toLocaleString()}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

