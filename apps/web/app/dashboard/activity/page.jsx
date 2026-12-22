"use client";
import React, { useEffect, useState } from 'react';
import useWorkspaceStore from '../../../store/useWorkspaceStore';
import { format } from 'date-fns';
import {
  Activity as ActivityIcon,
  MessageSquare,
  Paperclip,
  CheckCircle2,
  FolderPlus,
  Building2,
  Edit3,
  Trash2,
  Filter,
  Loader2,
} from 'lucide-react';

const ACTION_BADGE = {
  ORG_CREATED: { icon: Building2, color: 'text-indigo-500 bg-indigo-500/10' },
  PROJECT_CREATED: { icon: FolderPlus, color: 'text-emerald-500 bg-emerald-500/10' },
  TASK_CREATED: { icon: FolderPlus, color: 'text-blue-500 bg-blue-500/10' },
  TASK_COMPLETED: { icon: CheckCircle2, color: 'text-emerald-500 bg-emerald-500/10' },
  STATUS_CHANGED: { icon: Edit3, color: 'text-amber-500 bg-amber-500/10' },
  COMMENT_ADDED: { icon: MessageSquare, color: 'text-purple-500 bg-purple-500/10' },
  FILE_ATTACHED: { icon: Paperclip, color: 'text-sky-500 bg-sky-500/10' },
  TASK_DELETED: { icon: Trash2, color: 'text-red-500 bg-red-500/10' },
};

export default function ActivityLogsPage() {
  const { currentWorkspace, projects, activities, fetchProjects, fetchActivities } =
    useWorkspaceStore();
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!currentWorkspace?.id) return;
    setLoading(true);
    await Promise.all([
      fetchProjects(currentWorkspace.id),
      fetchActivities(currentWorkspace.id, selectedProjectId ? { projectId: selectedProjectId } : {}),
    ]);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [currentWorkspace?.id, selectedProjectId]);

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <ActivityIcon className="h-8 w-8 text-indigo-500" />
            Activity Logs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Real-time audit trail of workspace projects, task transitions, comments, and file attachments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
            className="rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#111116] px-3.5 py-2 text-xs font-bold"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                [{p.key}] {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      ) : activities.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-14 text-center">
          <ActivityIcon className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Activity Yet</h3>
          <p className="text-sm text-slate-500 mt-1">
            Create a project, move tasks, add comments, or attach files to populate the activity feed.
          </p>
        </div>
      ) : (
        <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0e0e12] divide-y divide-black/5 dark:divide-white/5">
          {activities.map((item) => {
            const meta = ACTION_BADGE[item.action] || {
              icon: ActivityIcon,
              color: 'text-slate-500 bg-slate-500/10',
            };
            const Icon = meta.icon;

            return (
              <div key={item.id} className="flex items-start gap-4 p-5 hover:bg-slate-50/70 dark:hover:bg-white/[0.02] transition-colors">
                <div className={`h-10 w-10 rounded-2xl flex items-center justify-center shrink-0 ${meta.color}`}>
                  <Icon className="h-5 w-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.content}
                    </span>
                    {item.project && (
                      <span
                        className="rounded-md px-2 py-0.5 text-[10px] font-black text-white"
                        style={{ backgroundColor: item.project.color || '#6366f1' }}
                      >
                        {item.project.key}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-xs text-slate-400">
                    <span>{item.actor?.name || 'System'}</span>
                    <span>•</span>
                    <span>{format(new Date(item.createdAt), 'MMM d, yyyy • h:mm a')}</span>
                    <span>•</span>
                    <span className="uppercase text-[10px] font-black tracking-wider">
                      {item.action.replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
