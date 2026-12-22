"use client";
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import useWorkspaceStore from '../../../store/useWorkspaceStore';
import { format } from 'date-fns';
import Swal from 'sweetalert2';
import {
  Kanban,
  Plus,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Trash2,
  Loader2,
} from 'lucide-react';

const PROJECT_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#0ea5e9'];

export default function ProjectsPage() {
  const { currentWorkspace, projects, fetchProjects, createProject, deleteProject, can, isLoading } =
    useWorkspaceStore();
  const canManageProjects = can('CREATE_PROJECT');

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    name: '',
    key: '',
    description: '',
    color: '#6366f1',
    deadline: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (currentWorkspace?.id) {
      fetchProjects(currentWorkspace.id);
    }
  }, [currentWorkspace?.id]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !currentWorkspace?.id) return;
    setSubmitting(true);
    try {
      await createProject({
        ...form,
        workspaceId: currentWorkspace.id,
        deadline: form.deadline || null,
      });
      setForm({ name: '', key: '', description: '', color: '#6366f1', deadline: '' });
      setShowCreate(false);
      Swal.fire({ icon: 'success', title: 'Project Board Created!', timer: 1400, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Creation Failed', text: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (e, project) => {
    e.preventDefault();
    e.stopPropagation();
    const res = await Swal.fire({
      title: `Delete "${project.name}"?`,
      text: 'This removes the project board.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
    });
    if (res.isConfirmed) {
      await deleteProject(project.id);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Kanban className="h-8 w-8 text-indigo-500" />
            Project Boards
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Organize team deliverables with Kanban boards, task assignments, deadlines, comments, and files.
          </p>
        </div>

        {canManageProjects && (
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20"
          >
            <Plus className="h-4 w-4" />
            New Project Board
          </button>
        )}
      </div>

      {isLoading && projects.length === 0 ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-14 text-center">
          <Kanban className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Project Boards Yet</h3>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Create your first project board to start tracking tasks across To Do, In Progress, In Review, and Done.
          </p>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Create Project Board
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {projects.map((project) => (
            <Link
              key={project.id}
              href={`/dashboard/projects/${project.id}`}
              className="group rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0e0e12] p-6 hover:border-indigo-500/50 transition-all shadow-sm hover:shadow-xl flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="h-10 w-10 rounded-2xl text-white flex items-center justify-center font-black text-xs shadow-md"
                      style={{ backgroundColor: project.color || '#6366f1' }}
                    >
                      {project.key}
                    </div>
                    <div>
                      <h3 className="font-black text-base text-slate-900 dark:text-white group-hover:text-indigo-500 transition-colors">
                        {project.name}
                      </h3>
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                        {project.status}
                      </span>
                    </div>
                  </div>
                  {canManageProjects && (
                    <button
                      onClick={(e) => handleDelete(e, project)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity"
                      title="Delete Project"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 mb-5">
                  {project.description || 'Collaborative project board for team tasks and workflows.'}
                </p>

                {/* Progress Bar */}
                <div className="mb-4">
                  <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                    <span className="text-slate-500">Progress</span>
                    <span className="text-slate-900 dark:text-white">
                      {project.stats?.progress || 0}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${project.stats?.progress || 0}%`,
                        backgroundColor: project.color || '#6366f1',
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-black/5 dark:border-white/5 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <span className="inline-flex items-center gap-1 font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                    {project.stats?.completedTasks || 0}/{project.stats?.totalTasks || 0}
                  </span>
                  {(project.stats?.overdueTasks || 0) > 0 && (
                    <span className="inline-flex items-center gap-1 font-bold text-red-500">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      {project.stats.overdueTasks} overdue
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 font-bold text-indigo-500">
                  {project.deadline && (
                    <span className="inline-flex items-center gap-1 text-slate-400 mr-1">
                      <Calendar className="h-3 w-3" />
                      {format(new Date(project.deadline), 'MMM d')}
                    </span>
                  )}
                  Open <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Create Project Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white dark:bg-[#111114] p-6 shadow-2xl">
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-4">
              Create Project Board
            </h3>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="text-xs font-bold uppercase text-slate-500">Project Name</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Mobile App v2"
                    className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-slate-500">Key</label>
                  <input
                    type="text"
                    maxLength={8}
                    value={form.key}
                    onChange={(e) => setForm({ ...form, key: e.target.value.toUpperCase() })}
                    placeholder="MOB"
                    className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Project scope and goals..."
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Target Deadline</label>
                <input
                  type="date"
                  value={form.deadline}
                  onChange={(e) => setForm({ ...form, deadline: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Board Accent Color</label>
                <div className="flex gap-2 mt-2">
                  {PROJECT_COLORS.map((c) => (
                    <button
                      type="button"
                      key={c}
                      onClick={() => setForm({ ...form, color: c })}
                      className={`h-7 w-7 rounded-full transition-transform ${
                        form.color === c ? 'scale-125 ring-2 ring-offset-2 ring-indigo-500' : ''
                      }`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-xl px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-sm font-bold text-white"
                >
                  {submitting ? 'Creating...' : 'Create Board'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
