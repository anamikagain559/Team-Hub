"use client";
import React, { useEffect, useState } from 'react';
import useWorkspaceStore from '../store/useWorkspaceStore';
import useAuthStore from '../store/useAuthStore';
import { format } from 'date-fns';
import {
  X,
  Calendar,
  Flag,
  MessageSquare,
  Paperclip,
  Send,
  Trash2,
  Upload,
  ExternalLink,
  Clock,
  Loader2,
  User,
} from 'lucide-react';
import Swal from 'sweetalert2';

const STATUS_OPTIONS = [
  { value: 'TODO', label: 'To Do' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'IN_REVIEW', label: 'In Review' },
  { value: 'DONE', label: 'Done' },
];

export default function TaskDetailsModal({ taskId, members = [], onClose, onTaskChanged }) {
  const {
    fetchTaskById,
    updateTask,
    updateTaskStatus,
    deleteTask,
    addTaskComment,
    deleteTaskComment,
    uploadTaskAttachment,
    deleteTaskAttachment,
    can,
  } = useWorkspaceStore();
  const { user } = useAuthStore();

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');
  const [postingComment, setPostingComment] = useState(false);
  const [uploading, setUploading] = useState(false);

  const loadTask = async () => {
    if (!taskId) return;
    setLoading(true);
    try {
      const data = await fetchTaskById(taskId);
      setTask(data);
    } catch (e) {
      console.error('Failed to load task details:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTask();
  }, [taskId]);

  const handleStatusChange = async (newStatus) => {
    try {
      await updateTaskStatus(task.id, newStatus);
      setTask((prev) => ({ ...prev, status: newStatus }));
      onTaskChanged?.();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Failed to update status' });
    }
  };

  const handleFieldUpdate = async (fields) => {
    try {
      const updated = await updateTask(task.id, fields);
      setTask((prev) => ({ ...prev, ...updated }));
      onTaskChanged?.();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Update failed', text: err.response?.data?.message || err.message });
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    try {
      const newComment = await addTaskComment(task.id, commentText.trim());
      setTask((prev) => ({
        ...prev,
        comments: [...(prev.comments || []), newComment],
      }));
      setCommentText('');
      onTaskChanged?.();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Comment failed', text: err.response?.data?.message || err.message });
    } finally {
      setPostingComment(false);
    }
  };

  const handleDeleteComment = async (commentId) => {
    try {
      await deleteTaskComment(commentId);
      setTask((prev) => ({
        ...prev,
        comments: (prev.comments || []).filter((c) => c.id !== commentId),
      }));
      onTaskChanged?.();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Delete failed', text: err.response?.data?.message || err.message });
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const attachment = await uploadTaskAttachment(task.id, file);
      setTask((prev) => ({
        ...prev,
        attachments: [attachment, ...(prev.attachments || [])],
      }));
      onTaskChanged?.();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Upload failed',
        text: err.response?.data?.message || 'Check Cloudinary config or file size (max 10MB).',
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    try {
      await deleteTaskAttachment(attachmentId);
      setTask((prev) => ({
        ...prev,
        attachments: (prev.attachments || []).filter((a) => a.id !== attachmentId),
      }));
      onTaskChanged?.();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Delete failed' });
    }
  };

  const handleDeleteTask = async () => {
    const confirm = await Swal.fire({
      title: 'Delete this task?',
      text: 'This will remove the task, comments, and attachments permanently.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
    });
    if (confirm.isConfirmed) {
      await deleteTask(task.id);
      onTaskChanged?.();
      onClose?.();
    }
  };

  if (!taskId) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden rounded-3xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0e12] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/5 dark:border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            {task?.project && (
              <span
                className="rounded-lg px-2.5 py-1 text-[11px] font-black uppercase text-white shrink-0"
                style={{ backgroundColor: task.project.color || '#6366f1' }}
              >
                {task.project.key}
              </span>
            )}
            <h2 className="text-lg font-black text-slate-900 dark:text-white truncate">
              {loading ? 'Loading task...' : task?.title}
            </h2>
          </div>
          <div className="flex items-center gap-2">
            {task && can('DELETE_TASK') && (
              <button
                onClick={handleDeleteTask}
                className="p-2 rounded-xl text-slate-400 hover:text-red-500 hover:bg-red-500/10"
                title="Delete Task"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {loading || !task ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x divide-black/5 dark:divide-white/10">
            {/* Left 2 Columns: Description, Attachments, Comments */}
            <div className="lg:col-span-2 p-6 space-y-6">
              <div>
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">
                  Description
                </h4>
                <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap rounded-2xl bg-slate-50 dark:bg-white/[0.03] p-4 border border-black/5 dark:border-white/5">
                  {task.description || 'No description provided.'}
                </p>
              </div>

              {/* File Attachments */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5">
                    <Paperclip className="h-3.5 w-3.5 text-indigo-500" />
                    Attachments ({task.attachments?.length || 0})
                  </h4>
                  <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-500 px-3 py-1.5 text-xs font-bold transition-all">
                    {uploading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Upload className="h-3.5 w-3.5" />
                    )}
                    {uploading ? 'Uploading...' : 'Attach File'}
                    <input type="file" className="hidden" onChange={handleFileUpload} disabled={uploading} />
                  </label>
                </div>

                {task.attachments?.length > 0 ? (
                  <div className="space-y-2">
                    {task.attachments.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between rounded-xl border border-black/5 dark:border-white/10 bg-slate-50 dark:bg-white/[0.02] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Paperclip className="h-4 w-4 text-indigo-500 shrink-0" />
                          <div className="min-w-0">
                            <a
                              href={att.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-bold text-slate-900 dark:text-white hover:text-indigo-500 flex items-center gap-1 truncate"
                            >
                              {att.fileName}
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                            <div className="text-[10px] text-slate-400">
                              Uploaded by {att.uploadedBy?.name || 'Member'} •{' '}
                              {att.fileSize ? `${Math.round(att.fileSize / 1024)} KB` : 'File'}
                            </div>
                          </div>
                        </div>
                        <button
                          onClick={() => handleDeleteAttachment(att.id)}
                          className="p-1.5 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">No files attached yet.</p>
                )}
              </div>

              {/* Comments Thread */}
              <div>
                <h4 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-1.5 mb-3">
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
                  Comments ({task.comments?.length || 0})
                </h4>

                <div className="space-y-3 mb-4 max-h-60 overflow-y-auto pr-1">
                  {(task.comments || []).map((c) => (
                    <div
                      key={c.id}
                      className="rounded-2xl border border-black/5 dark:border-white/5 bg-slate-50 dark:bg-white/[0.02] p-3.5"
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <div className="flex items-center gap-2">
                          <img
                            src={c.user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${c.user?.name}`}
                            alt=""
                            className="h-6 w-6 rounded-full"
                          />
                          <span className="text-xs font-bold text-slate-900 dark:text-white">
                            {c.user?.name}
                          </span>
                          <span className="text-[10px] text-slate-400">
                            {format(new Date(c.createdAt), 'MMM d, h:mm a')}
                          </span>
                        </div>
                        {user?.id === c.userId && (
                          <button
                            onClick={() => handleDeleteComment(c.id)}
                            className="text-slate-400 hover:text-red-500"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-sm text-slate-700 dark:text-slate-300">{c.content}</p>
                    </div>
                  ))}
                  {(!task.comments || task.comments.length === 0) && (
                    <p className="text-xs text-slate-400 italic">No comments yet. Start the discussion!</p>
                  )}
                </div>

                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder="Write a comment..."
                    className="flex-1 rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={postingComment || !commentText.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </form>
              </div>
            </div>

            {/* Right Column: Metadata & Activity */}
            <div className="p-6 space-y-5 bg-slate-50/50 dark:bg-white/[0.01]">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Status
                </label>
                <select
                  value={task.status === 'COMPLETED' ? 'DONE' : task.status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                >
                  {STATUS_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                  <Flag className="h-3 w-3" /> Priority
                </label>
                <select
                  value={task.priority}
                  onChange={(e) => handleFieldUpdate({ priority: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                >
                  <option value="LOW">LOW</option>
                  <option value="MEDIUM">MEDIUM</option>
                  <option value="HIGH">HIGH</option>
                  <option value="URGENT">URGENT</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                  <User className="h-3 w-3" /> Assignee
                </label>
                {members.length > 0 ? (
                  <select
                    value={task.assigneeId}
                    onChange={(e) => handleFieldUpdate({ assigneeId: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                  >
                    {members.map((m) => (
                      <option key={m.user?.id || m.userId} value={m.user?.id || m.userId}>
                        {m.user?.name || 'Member'}
                      </option>
                    ))}
                  </select>
                ) : (
                  <div className="mt-1 text-xs font-bold text-slate-700 dark:text-slate-300">
                    {task.assignee?.name || 'Unassigned'}
                  </div>
                )}
              </div>

              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1">
                  <Calendar className="h-3 w-3" /> Deadline
                </label>
                <input
                  type="date"
                  value={task.dueDate ? new Date(task.dueDate).toISOString().split('T')[0] : ''}
                  onChange={(e) => handleFieldUpdate({ dueDate: e.target.value || null })}
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                />
              </div>

              {/* Task Activity */}
              <div className="pt-4 border-t border-black/5 dark:border-white/10">
                <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-1 mb-3">
                  <Clock className="h-3 w-3" /> Activity Log
                </h4>
                <div className="space-y-2.5 max-h-48 overflow-y-auto">
                  {(task.activities || []).map((act) => (
                    <div key={act.id} className="text-[11px] text-slate-500 dark:text-slate-400">
                      <p className="text-slate-700 dark:text-slate-300">{act.content}</p>
                      <span className="text-[10px] opacity-70">
                        {format(new Date(act.createdAt), 'MMM d, h:mm a')}
                      </span>
                    </div>
                  ))}
                  {(!task.activities || task.activities.length === 0) && (
                    <p className="text-[11px] text-slate-400 italic">No activity recorded yet.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
