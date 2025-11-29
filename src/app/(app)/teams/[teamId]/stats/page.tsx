"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type Period = "7" | "30" | "90";

export default function TeamStatsPage() {
  const params = useParams<{ teamId: string }>();
  const teamId = params.teamId;

  const [period, setPeriod] = useState<Period>("30");
  const [loading, setLoading] = useState(true);
  const [creationTrends, setCreationTrends] = useState<any[]>([]);
  const [completionTrends, setCompletionTrends] = useState<any[]>([]);
  const [issuesPerMember, setIssuesPerMember] = useState<any[]>([]);
  const [completedPerMember, setCompletedPerMember] = useState<any[]>([]);
  const [statusPerProject, setStatusPerProject] = useState<any[]>([]);

  useEffect(() => {
    void loadStats();
  }, [teamId, period]);

  async function loadStats() {
    setLoading(true);
    const days = parseInt(period);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const projectIds = await getProjectIds();
    if (projectIds.length === 0) {
      setLoading(false);
      return;
    }

    // Load creation trends
    const { data: createdIssues } = await supabaseBrowserClient
      .from("issues")
      .select("created_at")
      .in("project_id", projectIds)
      .gte("created_at", startDate.toISOString())
      .is("deleted_at", null);

    // Load completion trends (issues moved to "Done" status)
    const { data: doneStatuses } = await supabaseBrowserClient
      .from("project_statuses")
      .select("id")
      .eq("name", "Done")
      .in("project_id", projectIds);

    const doneStatusIds = (doneStatuses || []).map((s) => s.id);
    const { data: completedIssues } = await supabaseBrowserClient
      .from("issues")
      .select("updated_at")
      .in("status_id", doneStatusIds)
      .gte("updated_at", startDate.toISOString())
      .is("deleted_at", null);

    // Group by date
    const creationByDate: Record<string, number> = {};
    const completionByDate: Record<string, number> = {};

    (createdIssues || []).forEach((issue) => {
      const date = new Date(issue.created_at).toLocaleDateString();
      creationByDate[date] = (creationByDate[date] || 0) + 1;
    });

    (completedIssues || []).forEach((issue) => {
      const date = new Date(issue.updated_at).toLocaleDateString();
      completionByDate[date] = (completionByDate[date] || 0) + 1;
    });

    const trends = Object.keys({ ...creationByDate, ...completionByDate })
      .sort()
      .map((date) => ({
        date,
        created: creationByDate[date] || 0,
        completed: completionByDate[date] || 0,
      }));

    setCreationTrends(trends);
    setCompletionTrends(trends);

    // Load issues per member
    const { data: members } = await supabaseBrowserClient
      .from("team_members")
      .select(
        `
        user_id,
        profiles!inner(name)
      `
      )
      .eq("team_id", teamId)
      .is("deleted_at", null);

    const memberStats = await Promise.all(
      (members || []).map(async (m: any) => {
        const { data: assigned } = await supabaseBrowserClient
          .from("issues")
          .select("id")
          .eq("assignee_id", m.user_id)
          .in("project_id", projectIds)
          .is("deleted_at", null);

        const { data: completed } = await supabaseBrowserClient
          .from("issues")
          .select("id")
          .eq("assignee_id", m.user_id)
          .in("status_id", doneStatusIds)
          .in("project_id", projectIds)
          .is("deleted_at", null);

        return {
          name: m.profiles.name,
          assigned: assigned?.length || 0,
          completed: completed?.length || 0,
        };
      })
    );

    setIssuesPerMember(memberStats);
    setCompletedPerMember(memberStats);

    // Load status per project
    const { data: projects } = await supabaseBrowserClient
      .from("projects")
      .select("id, name")
      .eq("team_id", teamId)
      .is("deleted_at", null);

    const statusStats = await Promise.all(
      (projects || []).map(async (p: any) => {
        const { data: statuses } = await supabaseBrowserClient
          .from("project_statuses")
          .select("id, name")
          .eq("project_id", p.id);

        const statusCounts: Record<string, number> = {};
        for (const status of statuses || []) {
          const { data: issues } = await supabaseBrowserClient
            .from("issues")
            .select("id")
            .eq("status_id", status.id)
            .is("deleted_at", null);

          statusCounts[status.name] = issues?.length || 0;
        }

        return {
          project: p.name,
          ...statusCounts,
        };
      })
    );

    setStatusPerProject(statusStats);
    setLoading(false);
  }

  async function getProjectIds(): Promise<string[]> {
    const { data } = await supabaseBrowserClient
      .from("projects")
      .select("id")
      .eq("team_id", teamId)
      .is("deleted_at", null);

    return (data || []).map((p) => p.id);
  }

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading statistics...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">Team Statistics</h1>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
          className="rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 focus:border-zinc-500 focus:outline-none focus:ring-1 focus:ring-zinc-500"
        >
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
          <option value="90">Last 90 days</option>
        </select>
      </div>

      <div className="space-y-6">
        {/* Creation/Completion Trends */}
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-zinc-900 sm:text-lg">
            Issue Creation & Completion Trends
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={creationTrends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis 
                dataKey="date" 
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
              />
              <Legend 
                wrapperStyle={{ fontSize: '12px', fontFamily: 'var(--font-geist-sans)' }}
              />
              <Line
                type="monotone"
                dataKey="created"
                stroke="#8884d8"
                name="Created"
                strokeWidth={2}
              />
              <Line
                type="monotone"
                dataKey="completed"
                stroke="#82ca9d"
                name="Completed"
                strokeWidth={2}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Issues Per Member */}
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-zinc-900 sm:text-lg">Assigned Issues Per Member</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={issuesPerMember}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis 
                dataKey="name" 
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
              />
              <Legend 
                wrapperStyle={{ fontSize: '12px', fontFamily: 'var(--font-geist-sans)' }}
              />
              <Bar dataKey="assigned" fill="#8884d8" name="Assigned" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Completed Per Member */}
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-zinc-900 sm:text-lg">Completed Issues Per Member</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={completedPerMember}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
              <XAxis 
                dataKey="name" 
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
              />
              <Legend 
                wrapperStyle={{ fontSize: '12px', fontFamily: 'var(--font-geist-sans)' }}
              />
              <Bar dataKey="completed" fill="#82ca9d" name="Completed" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Status Per Project */}
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-zinc-900 sm:text-lg">Issue Status Per Project</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-zinc-200">
                  <th className="px-3 py-2 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">Project</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">Backlog</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">In Progress</th>
                  <th className="px-3 py-2 text-left text-xs font-semibold text-zinc-700 sm:px-4 sm:text-sm">Done</th>
                </tr>
              </thead>
              <tbody>
                {statusPerProject.map((stat, idx) => (
                  <tr key={idx} className="border-b border-zinc-200">
                    <td className="px-3 py-2 text-xs font-medium text-zinc-900 sm:px-4 sm:text-sm">{stat.project}</td>
                    <td className="px-3 py-2 text-xs text-zinc-700 sm:px-4 sm:text-sm">{stat.Backlog || 0}</td>
                    <td className="px-3 py-2 text-xs text-zinc-700 sm:px-4 sm:text-sm">{stat["In Progress"] || 0}</td>
                    <td className="px-3 py-2 text-xs text-zinc-700 sm:px-4 sm:text-sm">{stat.Done || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

