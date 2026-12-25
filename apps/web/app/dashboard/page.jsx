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
  Sparkles,
  RefreshCw,
  AlertTriangle,
  Lightbulb,
  Bot,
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
  const {
    currentWorkspace,
    fetchDashboardStats,
    fetchWorkspaceExportData,
    generateWorkspaceSummary,
  } = useWorkspaceStore();
  const [chartData, setChartData] = useState([]);
  const [statusData, setStatusData] = useState([]);
  const [memberWorkload, setMemberWorkload] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [stats, setStats] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [aiInsight, setAiInsight] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState(null);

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

  useEffect(() => {
    setAiInsight(null);
    setAiError(null);
  }, [currentWorkspace?.id]);

  const handleGenerateAiInsights = async () => {
    if (!currentWorkspace?.id || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const result = await generateWorkspaceSummary(currentWorkspace.id);
      setAiInsight(result);
    } catch (error) {
      setAiError(
        error?.friendlyMessage ||
          error?.response?.data?.message ||
          'Unable to generate insights right now. Please try again.'
      );
    } finally {
      setAiLoading(false);
    }
  };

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

      {/* AI Workspace Copilot */}
      <section className="relative overflow-hidden rounded-3xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/[0.08] via-white to-sky-500/[0.06] p-6 sm:p-7 dark:from-indigo-500/[0.14] dark:via-white/[0.02] dark:to-sky-500/[0.08]">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-sky-500/10 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/25 bg-indigo-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-[0.18em] text-indigo-600 dark:text-indigo-300">
              <Sparkles className="h-3 w-3" />
              AI Copilot
            </div>
            <h2 className="mt-3 text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white">
              AI Workspace Insights
            </h2>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              Turn live tasks, goals, and deadlines into an executive summary, delivery risks, and recommended next actions.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGenerateAiInsights}
            disabled={aiLoading || !currentWorkspace?.id}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition-all hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {aiLoading ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" />
                Analyzing workspace...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                {aiInsight ? 'Regenerate insights' : 'Generate AI insights'}
              </>
            )}
          </button>
        </div>

        <div className="relative mt-6">
          {aiError && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-500/20 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{aiError}</p>
            </div>
          )}

          {!aiError && !aiInsight && !aiLoading && (
            <div className="grid gap-3 md:grid-cols-3">
              {[
                {
                  icon: TrendingUp,
                  title: 'Delivery health',
                  desc: 'See overall progress across projects, tasks, and goals.',
                },
                {
                  icon: AlertTriangle,
                  title: 'Risk detection',
                  desc: 'Surface overdue items and priority bottlenecks early.',
                },
                {
                  icon: Lightbulb,
                  title: 'Next best actions',
                  desc: 'Get focused recommendations grounded in current work.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-black/5 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.03]"
                >
                  <item.icon className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                  <div className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                    {item.title}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          )}

          {aiLoading && (
            <div className="flex items-center gap-3 rounded-2xl border border-black/5 bg-white/70 p-5 text-sm text-slate-600 dark:border-white/10 dark:bg-white/[0.03] dark:text-slate-300">
              <Bot className="h-5 w-5 animate-pulse text-indigo-500" />
              Reading workspace activity and preparing your insights...
            </div>
          )}

          {aiInsight && !aiLoading && (
            <div className="rounded-2xl border border-black/5 bg-white/80 p-5 shadow-sm dark:border-white/10 dark:bg-[#0c0c12]/80">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {aiInsight.headline}
                </h3>
                {aiInsight.generatedAt && (
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Generated {format(new Date(aiInsight.generatedAt), 'MMM d, h:mm a')}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                {aiInsight.summary}
              </p>

              {(aiInsight.risks?.length > 0 || aiInsight.recommendations?.length > 0) && (
                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {aiInsight.risks?.length > 0 && (
                    <div className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.06] p-4">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.16em] text-amber-600 dark:text-amber-400">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Risks & watchouts
                      </div>
                      <ul className="mt-3 space-y-2">
                        {aiInsight.risks.map((risk, index) => (
                          <li key={index} className="flex gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                            <span>{risk}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {aiInsight.recommendations?.length > 0 && (
                    <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4">
                      <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400">
                        <Lightbulb className="h-3.5 w-3.5" />
                        Recommended next actions
                      </div>
                      <ul className="mt-3 space-y-2">
                        {aiInsight.recommendations.map((action, index) => (
                          <li key={index} className="flex gap-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                            <span>{action}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </section>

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
