"use client";
import React, { useEffect, useState } from 'react';
import useWorkspaceStore from '../../../store/useWorkspaceStore';
import Swal from 'sweetalert2';
import {
  Building2,
  Plus,
  Users,
  Layers,
  Crown,
  Shield,
  UserPlus,
  Trash2,
  CheckCircle2,
  Sparkles,
  Loader2,
} from 'lucide-react';

export default function OrganizationPage() {
  const {
    organizations,
    currentOrganization,
    fetchOrganizations,
    setCurrentOrganization,
    createOrganization,
    fetchOrganizationDetails,
    updateOrganization,
    inviteOrgMember,
    updateOrgMemberRole,
    removeOrgMember,
    fetchWorkspaces,
  } = useWorkspaceStore();

  const [orgDetails, setOrgDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgDesc, setNewOrgDesc] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('MEMBER');
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    const orgs = await fetchOrganizations();
    const targetOrg = currentOrganization || orgs?.[0];
    if (targetOrg?.id) {
      try {
        const details = await fetchOrganizationDetails(targetOrg.id);
        setOrgDetails(details);
      } catch (e) {
        console.error(e);
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [currentOrganization?.id]);

  const handleCreateOrg = async (e) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    setSubmitting(true);
    try {
      await createOrganization({ name: newOrgName.trim(), description: newOrgDesc.trim() });
      setNewOrgName('');
      setNewOrgDesc('');
      setShowCreateModal(false);
      await fetchWorkspaces();
      await loadData();
      Swal.fire({ icon: 'success', title: 'Organization Created', timer: 1500, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Error', text: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInviteMember = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !orgDetails?.id) return;
    setSubmitting(true);
    try {
      await inviteOrgMember(orgDetails.id, { email: inviteEmail.trim(), role: inviteRole });
      setInviteEmail('');
      await loadData();
      Swal.fire({ icon: 'success', title: 'Member Added', timer: 1500, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Invite Failed', text: err.response?.data?.message || err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePlanChange = async (plan) => {
    if (!orgDetails?.id) return;
    try {
      await updateOrganization(orgDetails.id, { plan });
      await loadData();
      Swal.fire({ icon: 'success', title: `Switched to ${plan} Plan`, timer: 1500, showConfirmButton: false });
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Update Failed', text: err.response?.data?.message || err.message });
    }
  };

  const handleRoleChange = async (memberId, role) => {
    try {
      await updateOrgMemberRole(orgDetails.id, memberId, role);
      await loadData();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Role Update Failed', text: err.response?.data?.message || err.message });
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await removeOrgMember(orgDetails.id, memberId);
      await loadData();
    } catch (err) {
      Swal.fire({ icon: 'error', title: 'Remove Failed', text: err.response?.data?.message || err.message });
    }
  };

  const isOrgOwner = orgDetails?.currentUserRole === 'OWNER';
  const isOrgAdmin = ['OWNER', 'ADMIN'].includes(orgDetails?.currentUserRole);

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white flex items-center gap-3">
            <Building2 className="h-8 w-8 text-indigo-500" />
            Organization Management
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage multi-tenant organizations, subscription tiers, workspaces, and member roles.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition-all"
        >
          <Plus className="h-4 w-4" />
          New Organization
        </button>
      </div>

      {/* Organization Switcher Strip */}
      {organizations.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {organizations.map((org) => {
            const active = orgDetails?.id === org.id;
            return (
              <button
                key={org.id}
                onClick={() => setCurrentOrganization(org)}
                className={`flex items-center gap-3 rounded-2xl px-4 py-3 border text-left transition-all ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/10 text-slate-900 dark:text-white shadow-sm'
                    : 'border-black/10 dark:border-white/10 bg-white dark:bg-white/[0.02] text-slate-600 dark:text-slate-400 hover:border-indigo-500/40'
                }`}
              >
                <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-black">
                  {org.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-sm">{org.name}</div>
                  <div className="text-[11px] uppercase tracking-wider opacity-70">
                    {org.plan} • {org.currentUserRole}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      ) : !orgDetails ? (
        <div className="rounded-3xl border border-dashed border-black/10 dark:border-white/10 p-12 text-center">
          <Building2 className="h-12 w-12 text-slate-400 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">No Organization Yet</h3>
          <p className="text-sm text-slate-500 mt-1 mb-5">
            Create your first multi-tenant organization to organize teams, workspaces, and projects.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Create Organization
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Plan & Workspaces */}
          <div className="lg:col-span-2 space-y-6">
            {/* SaaS Plan Card */}
            <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0e0e11] p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="text-xs font-black uppercase tracking-widest text-indigo-500">
                    Tenant Subscription
                  </span>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white mt-1">
                    {orgDetails.name}{' '}
                    <span className="text-xs font-mono font-normal text-slate-400">
                      /{orgDetails.slug}
                    </span>
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/15 px-3 py-1 text-xs font-black text-indigo-500">
                  <Sparkles className="h-3.5 w-3.5" />
                  {orgDetails.plan} PLAN
                </span>
              </div>

              <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
                {orgDetails.description || 'Multi-tenant organization workspace hub.'}
              </p>

              {isOrgOwner && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {['FREE', 'PRO', 'ENTERPRISE'].map((tier) => (
                    <button
                      key={tier}
                      onClick={() => handlePlanChange(tier)}
                      className={`rounded-2xl border p-4 text-left transition-all ${
                        orgDetails.plan === tier
                          ? 'border-indigo-500 bg-indigo-500/10'
                          : 'border-black/10 dark:border-white/10 hover:border-indigo-500/40'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-sm text-slate-900 dark:text-white">{tier}</span>
                        {orgDetails.plan === tier && (
                          <CheckCircle2 className="h-4 w-4 text-indigo-500" />
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {tier === 'FREE' && 'Up to 10 members'}
                        {tier === 'PRO' && 'Unlimited members & boards'}
                        {tier === 'ENTERPRISE' && 'Dedicated SSO & SLA'}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Organization Workspaces */}
            <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0e0e11] p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Layers className="h-5 w-5 text-indigo-500" />
                  Workspaces ({orgDetails.workspaces?.length || 0})
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {(orgDetails.workspaces || []).map((ws) => (
                  <div
                    key={ws.id}
                    className="rounded-2xl border border-black/5 dark:border-white/10 p-4 bg-slate-50/70 dark:bg-white/[0.02]"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="h-9 w-9 rounded-xl text-white flex items-center justify-center font-black text-sm"
                        style={{ backgroundColor: ws.accentColor || '#6366f1' }}
                      >
                        {ws.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="font-bold text-sm text-slate-900 dark:text-white">
                          {ws.name}
                        </div>
                        <div className="text-xs text-slate-500">
                          {ws._count?.projects || 0} projects • {ws._count?.actionItems || 0} tasks •{' '}
                          {ws._count?.members || 0} members
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Organization Members */}
          <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0e0e11] p-6 flex flex-col">
            <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 mb-4">
              <Users className="h-5 w-5 text-indigo-500" />
              Org Members ({orgDetails.members?.length || 0})
            </h3>

            {isOrgAdmin && (
              <form onSubmit={handleInviteMember} className="space-y-2 mb-5 pb-5 border-b border-black/5 dark:border-white/10">
                <input
                  type="email"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  placeholder="Add registered user by email..."
                  className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2 text-sm"
                />
                <div className="flex gap-2">
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value)}
                    className="rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-bold"
                  >
                    <option value="MEMBER">MEMBER</option>
                    <option value="ADMIN">ADMIN</option>
                    <option value="OWNER">OWNER</option>
                  </select>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-3 py-2 text-xs font-bold text-white"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Add Member
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3 overflow-y-auto flex-1">
              {(orgDetails.members || []).map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-black/5 dark:border-white/5 p-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={m.user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${m.user?.name}`}
                      alt=""
                      className="h-8 w-8 rounded-full object-cover"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate text-slate-900 dark:text-white">
                        {m.user?.name}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{m.user?.email}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {isOrgAdmin ? (
                      <>
                        <select
                          value={m.role}
                          onChange={(e) => handleRoleChange(m.id, e.target.value)}
                          className="rounded-lg border border-black/10 dark:border-white/10 bg-transparent px-2 py-1 text-[10px] font-black uppercase"
                        >
                          <option value="OWNER">OWNER</option>
                          <option value="ADMIN">ADMIN</option>
                          <option value="MEMBER">MEMBER</option>
                        </select>
                        {m.role !== 'OWNER' && (
                          <button
                            onClick={() => handleRemoveMember(m.id)}
                            className="p-1.5 text-slate-400 hover:text-red-500"
                            title="Remove Member"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 dark:bg-white/5 px-2 py-1 text-[10px] font-black">
                        {m.role === 'OWNER' ? <Crown className="h-3 w-3 text-amber-500" /> : <Shield className="h-3 w-3 text-indigo-500" />}
                        {m.role}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Create Organization Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-white/10 bg-white dark:bg-[#111114] p-6 shadow-2xl">
            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-1">
              Create New Organization
            </h3>
            <p className="text-xs text-slate-500 mb-5">
              Includes an isolated tenant slug and a starter workspace automatically.
            </p>
            <form onSubmit={handleCreateOrg} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Organization Name</label>
                <input
                  type="text"
                  required
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  placeholder="e.g. Nexus Digital Labs"
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Description</label>
                <textarea
                  rows={3}
                  value={newOrgDesc}
                  onChange={(e) => setNewOrgDesc(e.target.value)}
                  placeholder="What teams or products does this organization manage?"
                  className="mt-1 w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3.5 py-2.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl px-4 py-2 text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2 text-sm font-bold text-white"
                >
                  {submitting ? 'Creating...' : 'Create Organization'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
