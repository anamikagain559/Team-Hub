"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Kanban,
  Download,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Users,
  Activity,
  ArrowRight,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import useWorkspaceStore from '@/store/useWorkspaceStore';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import Swal from 'sweetalert2';

const STATUS_COLORS = ['#64748b', '#3b82f6', '#f59e0b', '#10b981'];

export default function AnalyticsPage() {
  const { currentWorkspace, fetchDashboardStats, fetchWorkspaceExportData } = useWorkspaceStore();
  const [chartData, setChartData] = useState([]);
  const [statusData, setStatusData] = useState([]);
  const [memberWorkload, setMemberWorkload] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [stats, setStats] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      if (!currentWorkspace) return;
      setIsLoading(true);
      const result = await fetchDashboardStats(currentWorkspace.id);
      if (result) {
        setStats([
          {
            name: 'Project Boards',
            value: result.totalProjects ?? 0,
            icon: Kanban,
            color: 'text-indigo-500',
          },
          {
            name: 'Completion Rate',
            value: `${result.completionRate ?? 0}%`,
            icon: TrendingUp,
            color: 'text-emerald-500',
          },
          {
            name: 'Completed This Week',
            value: result.itemsCompletedThisWeek ?? 0,
            icon: CheckCircle,
            color: 'text-blue-500',
          },
          {
            name: 'Overdue Deadlines',
            value: result.overdueCount ?? 0,
            icon: AlertCircle,
            color: 'text-red-500',
          },
        ]);
        setChartData(result.chartData || []);
        setStatusData(result.taskStatusBreakdown || []);
        setMemberWorkload(result.memberWorkload || []);
        setRecentActivities(result.recentActivities || []);
      }
      setIsLoading(false);
    };

    loadStats();
  }, [currentWorkspace]);

  const handleExportCSV = async () => {
    if (!currentWorkspace) return;
    try {
      const result = await fetchWorkspaceExportData(currentWorkspace.id);
      const rows = [];

      rows.push(['--- PROJECTS ---']);
      rows.push(['Key', 'Name', 'Status', 'Lead', 'Deadline']);
      (result.projects || []).forEach((p) => {
        rows.push([
          p.key,
          p.name,
          p.status,
          p.lead?.name || 'N/A',
          p.deadline ? new Date(p.deadline).toLocaleDateString() : 'N/A',
        ]);
      });

      rows.push([]);
      rows.push(['--- TASKS / ACTION ITEMS ---']);
      rows.push(['Title', 'Project', 'Status', 'Priority', 'Assignee', 'Due Date']);
      (result.actionItems || []).forEach((t) => {
        rows.push([
          t.title,
          t.project?.name || 'General',
          t.status,
          t.priority,
          t.assignee?.name || 'N/A',
          t.dueDate ? new Date(t.dueDate).toLocaleDateString() : 'N/A',
        ]);
      });

      const csvContent = rows
        .map((e) => e.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(','))
        .join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute(
        'download',
        `${currentWorkspace.name.replace(/\s+/g, '_')}_Team_Analytics.csv`
      );
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      Swal.fire({
        title: 'Permission Denied',
        text: 'Only Workspace Administrators can export analytics data.',
        icon: 'error',
        background: '#171717',
        color: '#fff',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight">Team Analytics</h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time project velocity, task distribution, and team workload for{' '}
            <span className="font-bold text-indigo-500">{currentWorkspace?.name}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-bold text-white"
          >
            <Kanban className="h-4 w-4" />
            Project Boards
          </Link>
          <button
            onClick={handleExportCSV}
            className="flex items-center rounded-xl bg-black/5 dark:bg-white/10 px-4 py-2 text-sm font-semibold hover:bg-black/10 dark:hover:bg-white/20 transition-all border border-black/5 dark:border-white/10"
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.name}
            className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-white/[0.03] p-6"
          >
            <div className="flex items-center justify-between">
              <stat.icon className={cn('h-6 w-6', stat.color)} />
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                Live Metric
              </span>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black">{stat.value}</div>
              <div className="mt-1 text-xs text-slate-500 font-bold uppercase tracking-wider">
                {stat.name}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Weekly Completion Trend */}
        <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-white/[0.03] p-6">
          <h3 className="text-xs font-black mb-6 uppercase tracking-widest text-slate-400">
            Weekly Delivery Trend (Tasks & Goals)
          </h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="week" stroke="#737373" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#737373" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c0c0c',
                    border: '1px solid #ffffff15',
                    borderRadius: '16px',
                  }}
                />
                <Bar dataKey="completed" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={36}>
                  {chartData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={index === chartData.length - 1 ? '#6366f1' : '#6366f160'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Task Status Breakdown */}
        <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-white/[0.03] p-6">
          <h3 className="text-xs font-black mb-6 uppercase tracking-widest text-slate-400">
            Kanban Board Status Distribution
          </h3>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="status" stroke="#737373" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#737373" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0c0c0c',
                    border: '1px solid #ffffff15',
                    borderRadius: '16px',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={36}>
                  {statusData.map((_, index) => (
                    <Cell key={`st-${index}`} fill={STATUS_COLORS[index % STATUS_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Team Workload & Recent Activity Row */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Team Member Workload */}
        <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-white/[0.03] p-6">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2 mb-5">
            <Users className="h-4 w-4 text-indigo-500" />
            Team Member Workload
          </h3>
          <div className="space-y-4">
            {memberWorkload.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No tasks assigned yet.</p>
            ) : (
              memberWorkload.map((m) => {
                const pct = m.total > 0 ? Math.round((m.completed / m.total) * 100) : 0;
                return (
                  <div key={m.name} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>{m.name}</span>
                      <span className="text-slate-400">
                        {m.completed}/{m.total} done ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Recent Activity Feed */}
        <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-white/[0.03] p-6">
          <div className="flex items-center justify-between mb-5">
            <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-500" />
              Recent Activity Logs
            </h3>
            <Link
              href="/dashboard/activity"
              className="inline-flex items-center gap-1 text-xs font-bold text-indigo-500 hover:underline"
            >
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="space-y-3">
            {recentActivities.length === 0 ? (
              <p className="text-xs text-slate-500 italic">No recent activity logged yet.</p>
            ) : (
              recentActivities.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-3 rounded-2xl border border-black/5 dark:border-white/5 p-3"
                >
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {act.content}
                  </p>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {format(new Date(act.createdAt), 'MMM d, h:mm a')}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
