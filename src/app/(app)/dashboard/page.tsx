"use client";

import { useEffect, useState } from "react";
import { supabaseBrowserClient } from "@/lib/supabaseClient";
import { useRouter } from "next/navigation";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type MyIssue = {
  id: string;
  title: string;
  status_name: string;
  priority: string;
  due_date: string | null;
  project_name: string;
};

type MyComment = {
  id: string;
  content: string;
  issue_title: string;
  created_at: string;
};

type ProjectStats = {
  project_name: string;
  total_tasks: number;
};

type UserTaskStats = {
  user_name: string;
  total_tasks: number;
};

export default function PersonalDashboard() {
  const router = useRouter();
  const [myIssues, setMyIssues] = useState<MyIssue[]>([]);
  const [recentComments, setRecentComments] = useState<MyComment[]>([]);
  const [projectStats, setProjectStats] = useState<ProjectStats[]>([]);
  const [userTaskStats, setUserTaskStats] = useState<UserTaskStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void loadData();
  }, []);

  async function loadData() {
    const {
      data: { user },
    } = await supabaseBrowserClient.auth.getUser();
    if (!user) return;

    // Load my assigned issues
    const { data: issuesData } = await supabaseBrowserClient
      .from("issues")
      .select(
        `
        id,
        title,
        priority,
        due_date,
        project_statuses!inner(name),
        projects!inner(name)
      `
      )
      .eq("assignee_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(50);

    if (issuesData) {
      const issues = (issuesData as any[]).map((i) => ({
        id: i.id,
        title: i.title,
        status_name: i.project_statuses.name,
        priority: i.priority,
        due_date: i.due_date,
        project_name: i.projects.name,
      }));
      setMyIssues(issues);
    }

    // Load my recent comments
    const { data: commentsData } = await supabaseBrowserClient
      .from("comments")
      .select(
        `
        id,
        content,
        created_at,
        issues!inner(title)
      `
      )
      .eq("author_id", user.id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(5);

    if (commentsData) {
      const comments = (commentsData as any[]).map((c) => ({
        id: c.id,
        content: c.content,
        issue_title: c.issues.title,
        created_at: c.created_at,
      }));
      setRecentComments(comments);
    }

    // Load project stats (all projects user has access to)
    const { data: teamMemberships } = await supabaseBrowserClient
      .from("team_members")
      .select("team_id")
      .eq("user_id", user.id)
      .is("deleted_at", null);

    if (teamMemberships) {
      const teamIds = teamMemberships.map((tm) => tm.team_id);
      
      const { data: projectsData } = await supabaseBrowserClient
        .from("projects")
        .select("id, name")
        .in("team_id", teamIds)
        .is("deleted_at", null);

      if (projectsData) {
        const projectTaskCounts: Record<string, number> = {};
        
        for (const project of projectsData) {
          const { data: issuesData } = await supabaseBrowserClient
            .from("issues")
            .select("id")
            .eq("project_id", project.id)
            .is("deleted_at", null);
          
          projectTaskCounts[project.name] = issuesData?.length || 0;
        }

        setProjectStats(
          Object.entries(projectTaskCounts)
            .map(([project_name, total_tasks]) => ({
              project_name,
              total_tasks,
            }))
            .sort((a, b) => b.total_tasks - a.total_tasks)
            .slice(0, 10) // Top 10 projects
        );
      }
    }

    // Load user task stats (all users in teams user belongs to)
    const { data: allTeamMembers } = await supabaseBrowserClient
      .from("team_members")
      .select("team_id, user_id, profiles!inner(name)")
      .in("team_id", teamMemberships?.map((tm) => tm.team_id) || [])
      .is("deleted_at", null);

    if (allTeamMembers) {
      const userTaskCounts: Record<string, number> = {};
      const uniqueUsers = new Map<string, string>();

      // Get unique users
      (allTeamMembers as any[]).forEach((tm) => {
        if (tm.profiles && !uniqueUsers.has(tm.user_id)) {
          uniqueUsers.set(tm.user_id, tm.profiles.name);
        }
      });

      // Count tasks per user
      for (const [userId, userName] of uniqueUsers.entries()) {
        const { data: issuesData } = await supabaseBrowserClient
          .from("issues")
          .select("id")
          .eq("assignee_id", userId)
          .is("deleted_at", null);

        userTaskCounts[userName] = issuesData?.length || 0;
      }

      setUserTaskStats(
        Object.entries(userTaskCounts)
          .map(([user_name, total_tasks]) => ({
            user_name,
            total_tasks,
          }))
          .sort((a, b) => b.total_tasks - a.total_tasks)
          .slice(0, 10) // Top 10 users
      );
    }

    setLoading(false);
  }

  const issuesByStatus: Record<string, number> = {};
  myIssues.forEach((issue) => {
    issuesByStatus[issue.status_name] =
      (issuesByStatus[issue.status_name] || 0) + 1;
  });

  const dueToday = myIssues.filter((issue) => {
    if (!issue.due_date) return false;
    const due = new Date(issue.due_date);
    const today = new Date();
    return (
      due.getDate() === today.getDate() &&
      due.getMonth() === today.getMonth() &&
      due.getFullYear() === today.getFullYear()
    );
  });

  const dueSoon = myIssues.filter((issue) => {
    if (!issue.due_date) return false;
    const due = new Date(issue.due_date);
    const today = new Date();
    const daysDiff = Math.ceil(
      (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
    return daysDiff > 0 && daysDiff <= 7;
  });

  if (loading) {
    return (
      <div className="p-6">
        <p className="text-sm text-zinc-600">Loading dashboard...</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6">
      <h1 className="mb-6 text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl">My Dashboard</h1>

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-medium text-zinc-600">
            Total Assigned Issues
          </h3>
          <p className="text-3xl font-bold tracking-tight text-zinc-900">{myIssues.length}</p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-medium text-zinc-600">
            Due Today
          </h3>
          <p className="text-3xl font-bold tracking-tight text-red-600">{dueToday.length}</p>
        </div>
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-2 text-sm font-medium text-zinc-600">
            Due Soon (7 days)
          </h3>
          <p className="text-3xl font-bold tracking-tight text-yellow-600">{dueSoon.length}</p>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">Issues by Status</h3>
          <div className="space-y-2">
            {Object.entries(issuesByStatus).map(([status, count]) => (
              <div key={status} className="flex items-center justify-between py-1">
                <span className="text-sm text-zinc-700">{status}</span>
                <span className="text-sm font-semibold text-zinc-900">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">My Recent Comments</h3>
          <div className="space-y-3">
            {recentComments.length === 0 ? (
              <p className="text-sm text-zinc-400">No recent comments</p>
            ) : (
              recentComments.map((comment) => (
                <div key={comment.id} className="border-b border-zinc-200 pb-2 last:border-0">
                  <p className="text-xs font-medium text-zinc-900">{comment.issue_title}</p>
                  <p className="mt-1 text-xs text-zinc-600 line-clamp-2">
                    {comment.content}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    {new Date(comment.created_at).toLocaleDateString()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">Tasks by Project</h3>
          {projectStats.length === 0 ? (
            <p className="text-sm text-zinc-400">No project data</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={projectStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis 
                  dataKey="project_name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  style={{ fontSize: '11px', fontFamily: 'var(--font-geist-sans)' }}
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
                  formatter={(value: any) => [value, 'Tasks']}
                />
                <Bar dataKey="total_tasks" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>

        <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
          <h3 className="mb-4 text-sm font-semibold text-zinc-900">Tasks by User</h3>
          {userTaskStats.length === 0 ? (
            <p className="text-sm text-zinc-400">No user data</p>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={userTaskStats}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e4e4e7" />
                <XAxis 
                  dataKey="user_name" 
                  angle={-45}
                  textAnchor="end"
                  height={80}
                  style={{ fontSize: '11px', fontFamily: 'var(--font-geist-sans)' }}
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
                  formatter={(value: any) => [value, 'Tasks']}
                />
                <Bar dataKey="total_tasks" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="rounded-md border border-zinc-200 bg-white p-4 shadow-sm">
        <h3 className="mb-4 text-sm font-semibold text-zinc-900">My Assigned Issues</h3>
        <div className="space-y-2">
          {myIssues.length === 0 ? (
            <p className="text-sm text-zinc-400">No assigned issues</p>
          ) : (
            myIssues.slice(0, 10).map((issue) => (
              <div
                key={issue.id}
                className="flex items-center justify-between rounded-md border border-zinc-200 p-3 transition-colors hover:bg-zinc-50"
              >
                <div className="flex-1">
                  <p className="text-sm font-medium text-zinc-900">{issue.title}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {issue.project_name} • {issue.status_name}
                  </p>
                </div>
                {issue.due_date && (
                  <p className="ml-4 text-xs text-zinc-500">
                    {new Date(issue.due_date).toLocaleDateString()}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

