"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import NotificationBell from "@/components/notifications/NotificationBell";

export default function Header({
  onMenuClick,
}: {
  onMenuClick?: () => void;
}) {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    void loadUser();
  }, []);

  async function loadUser() {
    const {
      data: { user: currentUser },
    } = await supabaseBrowserClient.auth.getUser();
    setUser(currentUser);
  }

  async function handleLogout() {
    await supabaseBrowserClient.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <header className="border-b border-zinc-200 bg-white p-3 sm:p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onMenuClick}
            className="rounded-md p-2 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 md:hidden"
            aria-label="Menu"
          >
            <svg
              className="h-6 w-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 6h16M4 12h16M4 18h16"
              />
            </svg>
          </button>
          <h1 className="text-base font-semibold tracking-tight text-zinc-900 sm:text-lg">Jira Lite AI</h1>
        </div>
        <div className="flex flex-1 items-center gap-2 sm:gap-4 sm:justify-end">
          {/* Global Search */}
          <div className="hidden flex-1 max-w-md sm:block">
            <input
              type="text"
              placeholder="Search issues, projects, teams..."
              className="w-full rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const query = (e.target as HTMLInputElement).value.trim();
                  if (query) {
                    window.location.href = `/search?q=${encodeURIComponent(query)}`;
                  }
                }
              }}
            />
          </div>
          <NotificationBell />
          {user && (
            <div className="flex items-center gap-1 sm:gap-2">
              <a
                href="/settings/profile"
                className="hidden text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-900 sm:block sm:text-sm"
              >
                Settings
              </a>
              <span className="hidden text-xs font-medium text-zinc-600 sm:block sm:text-sm">
                {user.email?.split("@")[0]}
              </span>
              <button
                onClick={handleLogout}
                className="rounded-md bg-zinc-100 px-2 py-1 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-200 hover:text-zinc-900 sm:px-3 sm:text-sm"
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

