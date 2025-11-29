"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import "../globals.css";
import { AuthGuard } from "@/components/auth/AuthGuard";
import Header from "@/components/layout/Header";
import { ReactQueryProvider } from "@/lib/react-query";

export default function AppLayout({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  return (
    <ReactQueryProvider>
      <AuthGuard>
        <div className="flex min-h-screen flex-col bg-zinc-50">
          <Header onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
          <div className="flex flex-1">
          {/* Mobile Sidebar Overlay */}
          {sidebarOpen && (
            <div
              className="fixed inset-0 z-40 bg-black bg-opacity-50 md:hidden"
              onClick={() => setSidebarOpen(false)}
            />
          )}

          {/* Sidebar */}
          <aside
            className={`fixed left-0 top-0 z-50 h-full w-64 transform border-r border-zinc-200 bg-white p-4 transition-transform duration-300 ease-in-out md:relative md:translate-x-0 ${
              sidebarOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            <nav className="space-y-1">
              <button
                onClick={() => setSidebarOpen(false)}
                className="mb-4 block w-full rounded-md px-3 py-2 text-left text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-100 md:hidden"
              >
                ✕ Close
              </button>
              <a
                href="/dashboard"
                onClick={() => setSidebarOpen(false)}
                className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  pathname === "/dashboard"
                    ? "bg-zinc-100 text-zinc-900"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                Dashboard
              </a>
              <a
                href="/projects"
                onClick={() => setSidebarOpen(false)}
                className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  pathname?.startsWith("/projects")
                    ? "bg-zinc-100 text-zinc-900"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                Projects
              </a>
              <a
                href="/teams"
                onClick={() => setSidebarOpen(false)}
                className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  pathname?.startsWith("/teams")
                    ? "bg-zinc-100 text-zinc-900"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                Teams
              </a>
              <a
                href="/settings/profile"
                onClick={() => setSidebarOpen(false)}
                className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  pathname?.startsWith("/settings")
                    ? "bg-zinc-100 text-zinc-900"
                    : "text-zinc-700 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                Settings
              </a>
            </nav>
          </aside>

          {/* Main Content */}
          <main className="flex-1 overflow-x-hidden">{children}</main>
        </div>
      </div>
      </AuthGuard>
    </ReactQueryProvider>
  );
}


