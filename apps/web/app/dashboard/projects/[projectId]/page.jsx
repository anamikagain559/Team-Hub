"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import useWorkspaceStore from '../../../../store/useWorkspaceStore';
import useAuthStore from '../../../../store/useAuthStore';
import TaskDetailsModal from '../../../../components/TaskDetailsModal';
import { format } from 'date-fns';
import Swal from 'sweetalert2';
import {
  ArrowLeft,
  Plus,
  Calendar,
  MessageSquare,
  Paperclip,
  Loader2,
  AlertCircle,
  Sparkles,
} from 'lucide-react';

const COLUMNS = [
  { id: 'TODO', title: 'To Do', dot: 'bg-slate-400' },
  { id: 'IN_PROGRESS', title: 'In Progress', dot: 'bg-blue-500' },
  { id: 'IN_REVIEW', title: 'In Review', dot: 'bg-amber-500' },
  { id: 'DONE', title: 'Done', dot: 'bg-emerald-500' },
];

const PRIORITY_STYLES = {
  LOW: 'bg-slate-500/15 text-slate-500',
  MEDIUM: 'bg-blue-500/15 text-blue-500',
  HIGH: 'bg-amber-500/15 text-amber-500',
  URGENT: 'bg-red-500/15 text-red-500',
};

export default function ProjectBoardPage() {
  const params = useParams();
  const projectId = params?.projectId;
  const { fetchProjectById, createTask, updateTaskStatus, generateTaskWithAI } = useWorkspaceStore();
  const { user } = useAuthStore();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [draggedTaskId, setDraggedTaskId] = useState(null);
  const [showAddTask, setShowAddTask] = useState(false);
  const [newTask, setNewTask] = useState({
    title: '',
    description: '',
    assigneeId: '',
    priority: 'MEDIUM',
    status: 'TODO',
    dueDate: '',
  });
  const [creating, setCreating] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);

  const loadBoard = async () => {
    if (!projectId) return;
    try {
      const data = await fetchProjectById(projectId);
      setProject(data);
      if (!newTask.assigneeId && data?.workspace?.members?.length > 0) {
        setNewTask((prev) => ({
          ...prev,
          assigneeId: user?.id || data.workspace.members[0].user.id,
        }));
      }
    } catch (err) {
      console.error('Failed to fetch project board:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoard();
  }, [projectId]);

  const handleDrop = async (targetStatus) => {
    if (!draggedTaskId) return;
    const taskId = draggedTaskId;
    setDraggedTaskId(null);

    // Optimistic update on board
    setProject((prev) => ({
      ...prev,
      tasks: (prev?.tasks || []).map((t) =>
        t.id === taskId ? { ...t, status: targetStatus } : t
      ),
    }));

    try {
      await updateTaskStatus(taskId, targetStatus);
    } catch (err) {
      loadBoard();
    }
  };

  const handleGenerateWithAI = async () => {
    if (!newTask.title.trim()) {
      Swal.fire({
        icon: 'info',
        title: 'Enter a Task Title First',
        text: 'Type a short task title and click AI Generate to auto-fill description & priority.',
        timer: 2200,
        showConfirmButton: false,
      });
      return;
    }
    setGeneratingAI(true);
    try {
      const aiResult = await generateTaskWithAI({
        title: newTask.title.trim(),
        projectName: project?.name,
        dueDate: newTask.dueDate || null,
      });
      setNewTask((prev) => ({
        ...prev,
        description: aiResult.description || prev.description,
        priority: aiResult.priority || prev.priority,
      }));
    } catch (err) {
      // GlobalErrorHandler shows the clean SweetAlert2 error
    } finally {
      setGeneratingAI(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTask.title.trim() || !project?.workspaceId) return;
    setCreating(true);
    try {
      await createTask({
        title: newTask.title.trim(),
        description: newTask.description.trim(),
        assigneeId: newTask.assigneeId || user?.id,
        projectId: project.id,
        workspaceId: project.workspaceId,
        priority: newTask.priority,
        status: newTask.status,
        dueDate: newTask.dueDate || null,
      });
      setNewTask({
        title: '',
        description: '',
        assigneeId: user?.id || project?.workspace?.members?.[0]?.user?.id || '',
        priority: 'MEDIUM',
        status: 'TODO',
        dueDate: '',
      });
      setShowAddTask(false);
      await loadBoard();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.response?.data?.message || err.message });
    } finally {
      setCreating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!project) {
    return (
      <div className="text-center py-20">
        <p className="text-slate-500">Project not found.</p>
        <Link href="/dashboard/projects" className="text-indigo-500 font-bold text-sm mt-2 inline-block">
          Back to Project Boards
        </Link>
      </div>
    );
  }

  const members = project.workspace?.members || [];
  const tasks = project.tasks || [];

  return (
    <div className="space-y-6 pb-12">
      {/* Board Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-indigo-500 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Project Boards
          </Link>
          <div className="flex items-center gap-3">
            <span
              className="rounded-xl px-2.5 py-1 text-xs font-black text-white"
              style={{ backgroundColor: project.color || '#6366f1' }}
            >
              {project.key}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              {project.name}
            </h1>
          </div>
          {project.description && (
            <p className="text-xs text-slate-500 mt-1">{project.description}</p>
          )}
        </div>

        <button
          onClick={() => setShowAddTask(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20"
        >
          <Plus className="h-4 w-4" />
          Add Task
        </button>
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => {
            const normalized = t.status === 'COMPLETED' ? 'DONE' : t.status;
            return normalized === col.id;
          });

          return (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(col.id)}
              className="rounded-3xl border border-black/5 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] p-4 flex flex-col min-h-[420px]"
            >
              <div className="flex items-center justify-between mb-4 px-1">
                <div className="flex items-center gap-2">
                  <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
                  <h3 className="text-xs font-black uppercase tracking-widest text-slate-700 dark:text-slate-300">
                    {col.title}
                  </h3>
                </div>
                <span className="rounded-full bg-black/5 dark:bg-white/10 px-2 py-0.5 text-[11px] font-black text-slate-600 dark:text-slate-300">
                  {colTasks.length}
                </span>
              </div>

              <div className="space-y-3 flex-1">
                {colTasks.map((task) => {
                  const isOverdue =
                    task.dueDate &&
                    col.id !== 'DONE' &&
                    new Date(task.dueDate) < new Date();

                  return (
                    <div
                      key={task.id}
                      draggable
                      onDragStart={() => setDraggedTaskId(task.id)}
                      onClick={() => setSelectedTaskId(task.id)}
                      className="cursor-pointer rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#111116] p-4 shadow-sm hover:border-indigo-500/50 hover:shadow-md transition-all space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[10px] font-black uppercase ${
                            PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.MEDIUM
                          }`}
                        >
                          {task.priority}
                        </span>
                        {task.dueDate && (
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-bold ${
                              isOverdue ? 'text-red-500' : 'text-slate-400'
                            }`}
                          >
                            {isOverdue ? (
                              <AlertCircle className="h-3 w-3" />
                            ) : (
                              <Calendar className="h-3 w-3" />
                            )}
                            {format(new Date(task.dueDate), 'MMM d')}
                          </span>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {task.title}
                      </h4>

                      <div className="flex items-center justify-between pt-2 border-t border-black/5 dark:border-white/5">
                        <div className="flex items-center gap-2">
                          <img
                            src={
                              task.assignee?.avatar ||
                              `https://api.dicebear.com/7.x/avataaars/svg?seed=${task.assignee?.name || 'User'}`
                            }
                            alt=""
                            className="h-6 w-6 rounded-full object-cover"
                            title={task.assignee?.name}
                          />
                          <span className="text-[11px] font-medium text-slate-500 truncate max-w-[90px]">
                            {task.assignee?.name}
                          </span>
                        </div>

                        <div className="flex items-center gap-2.5 text-[11px] text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" />
                            {task._count?.comments || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Paperclip className="h-3 w-3" />
                            {task._count?.attachments || 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {colTasks.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-black/10 dark:border-white/10 py-10 text-center text-xs text-slate-400">
                    Drop tasks here
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Task Modal */}
      {showAddTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white dark:bg-[#111114] p-6 shadow-2xl">
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-4">
              Add Task to {project.name}
            </h3>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Task Title</label>
                <input
                  type="text"
                  required
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  placeholder="e.g. Build Stripe webhook handler"
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase text-slate-500">Description</label>
                  <button
                    type="button"
                    onClick={handleGenerateWithAI}
                    disabled={generatingAI}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 px-2.5 py-1 text-[11px] font-black text-indigo-400 transition-colors disabled:opacity-50"
                  >
                    {generatingAI ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    {generatingAI ? 'Generating...' : 'AI Generate Description & Priority'}
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  placeholder="Acceptance criteria & context..."
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-slate-500">Assignee</label>
                  <select
                    value={newTask.assigneeId}
                    onChange={(e) => setNewTask({ ...newTask, assigneeId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                  >
                    {members.map((m) => (
                      <option key={m.user.id} value={m.user.id}>
                        {m.user.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-slate-500">Priority</label>
                  <select
                    value={newTask.priority}
                    onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                  >
                    <option value="LOW">LOW</option>
                    <option value="MEDIUM">MEDIUM</option>
                    <option value="HIGH">HIGH</option>
                    <option value="URGENT">URGENT</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold uppercase text-slate-500">Column</label>
                  <select
                    value={newTask.status}
                    onChange={(e) => setNewTask({ ...newTask, status: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                  >
                    {COLUMNS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-slate-500">Deadline</label>
                  <input
                    type="date"
                    value={newTask.dueDate}
                    onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddTask(false)}
                  className="rounded-xl px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-sm font-bold text-white"
                >
                  {creating ? 'Adding...' : 'Add Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Task Details Modal (Comments + Attachments + Activity) */}
      {selectedTaskId && (
        <TaskDetailsModal
          taskId={selectedTaskId}
          members={members}
          onClose={() => setSelectedTaskId(null)}
          onTaskChanged={loadBoard}
        />
      )}
    </div>
  );
}
