"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type IssueStats = {
  status_name: string;
  count: number;
};

type PriorityStats = {
  priority: string;
  count: number;
};

export default function ProjectDashboard() {
  const params = useParams<{ teamId: string; projectId: string }>();
  const projectId = params.projectId;

  const [statusStats, setStatusStats] = useState<IssueStats[]>([]);
  const [priorityStats, setPriorityStats] = useState<PriorityStats[]>([]);
  const [recentIssues, setRecentIssues] = useState<any[]>([]);
  const [dueSoonIssues, setDueSoonIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadData();
  }, [projectId]);

  async function loadData() {
    // Load issues by status
    const { data: issuesData } = await supabaseBrowserClient
      .from("issues")
      .select(
        `
        id,
        title,
        priority,
        due_date,
        created_at,
        project_statuses!inner(name)
      `
      )
      .eq("project_id", projectId)
      .is("deleted_at", null);

    if (issuesData) {
      const issues = issuesData as any[];

      // Status stats
      const statusCounts: Record<string, number> = {};
      issues.forEach((issue) => {
        statusCounts[issue.project_statuses.name] =
          (statusCounts[issue.project_statuses.name] || 0) + 1;
      });
      setStatusStats(
        Object.entries(statusCounts).map(([status_name, count]) => ({
          status_name,
          count,
        }))
      );

      // Priority stats
      const priorityCounts: Record<string, number> = {};
      issues.forEach((issue) => {
        priorityCounts[issue.priority] =
          (priorityCounts[issue.priority] || 0) + 1;
      });
      setPriorityStats(
        Object.entries(priorityCounts).map(([priority, count]) => ({
          priority,
          count,
        }))
      );

      // Recent issues
      const recent = issues
        .sort(
          (a, b) =>
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
        )
        .slice(0, 5);
      setRecentIssues(recent);

      // Due soon (within 7 days)
      const now = new Date();
      const sevenDaysLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const dueSoon = issues
        .filter((issue) => {
          if (!issue.due_date) return false;
          const due = new Date(issue.due_date);
          return due >= now && due <= sevenDaysLater;
        })
        .sort((a, b) => {
          const dueA = new Date(a.due_date).getTime();
          const dueB = new Date(b.due_date).getTime();
          return dueA - dueB;
        })
        .slice(0, 5);
      setDueSoonIssues(dueSoon);
    }

    setLoading(false);
  }

  const totalIssues = statusStats.reduce((sum, s) => sum + s.count, 0);
  const doneCount =
    statusStats.find((s) => s.status_name.toLowerCase() === "done")?.count || 0;
  const completionRate = totalIssues > 0 ? (doneCount / totalIssues) * 100 : 0;

  const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6"];

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <h1 className="mb-6 text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Project Dashboard</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-medium text-zinc-600">
            Total Issues
          </h3>
          <p className="text-3xl font-bold tracking-tight text-zinc-900">{totalIssues}</p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-medium text-zinc-600">
            Completion Rate
          </h3>
          <p className="text-3xl font-bold tracking-tight text-zinc-900">{completionRate.toFixed(1)}%</p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-medium text-zinc-600">
            Done Issues
          </h3>
          <p className="text-3xl font-bold tracking-tight text-zinc-900">{doneCount}</p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">Issues by Status</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={statusStats}
                dataKey="count"
                nameKey="status_name"
                cx="50%"
                cy="50%"
                outerRadius={80}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                labelLine={false}
              >
                {statusStats.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e4e4e7',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontFamily: 'var(--font-geist-sans)',
                }}
                formatter={(value: any) => [value, 'Count']}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">Issues by Priority</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={priorityStats}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis 
                dataKey="priority" 
                style={{ fontSize: '12px', fontFamily: 'var(--font-geist-sans)' }}
              />
              <YAxis 
                style={{ fontSize: '12px', fontFamily: 'var(--font-geist-sans)' }}
              />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'white',
                  border: '1px solid #e4e4e7',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontFamily: 'var(--font-geist-sans)',
                }}
                formatter={(value: any) => [value, 'Count']}
              />
              <Bar dataKey="count" fill="#3b82f6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">Recently Created Issues</h3>
          <div className="space-y-2">
            {recentIssues.length === 0 ? (
              <p className="text-sm text-zinc-400">No recent issues</p>
            ) : (
              recentIssues.map((issue) => (
                <div key={issue.id} className="border-b border-zinc-200 pb-2 last:border-0">
                  <p className="text-sm font-medium text-zinc-900">{issue.title}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {new Date(issue.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">Issues Due Soon (7 days)</h3>
          <div className="space-y-2">
            {dueSoonIssues.length === 0 ? (
              <p className="text-sm text-zinc-400">No issues due soon</p>
            ) : (
              dueSoonIssues.map((issue) => (
                <div key={issue.id} className="border-b border-zinc-200 pb-2 last:border-0">
                  <p className="text-sm font-medium text-zinc-900">{issue.title}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    Due: {new Date(issue.due_date).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

