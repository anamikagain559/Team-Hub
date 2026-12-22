"use client";
import React, { useEffect, useState } from 'react';
import useWorkspaceStore from '../../../store/useWorkspaceStore';
import useAuthStore from '../../../store/useAuthStore';
import { format } from 'date-fns';
import Swal from 'sweetalert2';
import {
  ShieldAlert,
  Building2,
  Layers,
  Users,
  DollarSign,
  Search,
  Lock,
  Loader2,
  Kanban,
} from 'lucide-react';

const PLAN_BADGE = {
  FREE: 'bg-slate-500/15 text-slate-400',
  PRO: 'bg-indigo-500/15 text-indigo-400',
  ENTERPRISE: 'bg-amber-500/15 text-amber-400',
};

export default function SuperAdminPage() {
  const { fetchSuperAdminOverview, adminUpdateOrgPlan } = useWorkspaceStore();
  const { user } = useAuthStore();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchSuperAdminOverview();
      setData(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Access denied. Super Admin privileges required.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  const handlePlanChange = async (orgId, newPlan) => {
    try {
      await adminUpdateOrgPlan(orgId, newPlan);
      await loadOverview();
      Swal.fire({
        icon: 'success',
        title: `Plan updated to ${newPlan}`,
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Update failed',
        text: err.response?.data?.message || err.message,
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (error || user?.role !== 'ADMIN') {
    return (
      <div className="rounded-3xl border border-red-500/20 bg-red-500/5 p-12 text-center max-w-xl mx-auto mt-12">
        <Lock className="h-12 w-12 text-red-500 mx-auto mb-3" />
        <h2 className="text-xl font-black text-slate-900 dark:text-white">Super Admin Access Only</h2>
        <p className="text-sm text-slate-500 mt-2">
          {error || 'Only Global Platform Administrators can view multi-tenant platform analytics.'}
        </p>
      </div>
    );
  }

  const stats = data?.stats || {};
  const organizations = (data?.organizations || []).filter((org) => {
    const q = search.toLowerCase();
    return (
      org.name.toLowerCase().includes(q) ||
      org.slug.toLowerCase().includes(q) ||
      (org.owner?.email || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-amber-500 mb-2">
            <ShieldAlert className="h-3.5 w-3.5" />
            Platform Owner Console
          </span>
          <h1 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white">
            Super Admin — SaaS Tenants
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Monitor all registered Organizations, subscribed plans, workspace counts, and estimated MRR while keeping private tenant tasks isolated.
          </p>
        </div>
      </div>

      {/* Platform KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {[
          {
            label: 'Total Organizations',
            value: stats.totalOrganizations || 0,
            icon: Building2,
            color: 'text-indigo-500',
          },
          {
            label: 'Total Workspaces',
            value: stats.totalWorkspaces || 0,
            icon: Layers,
            color: 'text-sky-500',
          },
          {
            label: 'Total Platform Users',
            value: stats.totalUsers || 0,
            icon: Users,
            color: 'text-emerald-500',
          },
          {
            label: 'Estimated MRR',
            value: `$${stats.estimatedMRR || 0}`,
            icon: DollarSign,
            color: 'text-amber-500',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0e0e12] p-6"
          >
            <div className="flex items-center justify-between">
              <card.icon className={`h-6 w-6 ${card.color}`} />
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                Global Stat
              </span>
            </div>
            <div className="mt-4">
              <div className="text-3xl font-black text-slate-900 dark:text-white">{card.value}</div>
              <div className="text-xs font-bold text-slate-500 uppercase tracking-wider mt-1">
                {card.label}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Plan Distribution Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {['FREE', 'PRO', 'ENTERPRISE'].map((tier) => (
          <div
            key={tier}
            className="rounded-2xl border border-black/5 dark:border-white/10 bg-white dark:bg-white/[0.02] p-4 flex items-center justify-between"
          >
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                {tier} Tier Tenants
              </span>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">
                {stats.planBreakdown?.[tier] || 0}
              </div>
            </div>
            <span className={`rounded-xl px-3 py-1 text-xs font-black ${PLAN_BADGE[tier]}`}>
              {tier === 'FREE' ? '$0/mo' : tier === 'PRO' ? '$29/mo' : '$99/mo'}
            </span>
          </div>
        ))}
      </div>

      {/* Tenants Table */}
      <div className="rounded-3xl border border-black/5 dark:border-white/10 bg-white dark:bg-[#0e0e12] overflow-hidden">
        <div className="p-5 border-b border-black/5 dark:border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Registered Tenant Organizations ({organizations.length})
          </h2>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search org, slug, or owner..."
              className="w-full rounded-xl border border-black/10 dark:border-white/10 bg-slate-50 dark:bg-white/5 pl-9 pr-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 dark:bg-white/[0.02] text-[10px] font-black uppercase tracking-widest text-slate-400">
              <tr>
                <th className="px-6 py-3.5">Organization</th>
                <th className="px-6 py-3.5">Owner</th>
                <th className="px-6 py-3.5">Workspaces</th>
                <th className="px-6 py-3.5">Projects</th>
                <th className="px-6 py-3.5">Members</th>
                <th className="px-6 py-3.5">Plan Tier</th>
                <th className="px-6 py-3.5">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/5 dark:divide-white/5">
              {organizations.map((org) => (
                <tr key={org.id} className="hover:bg-slate-50/70 dark:hover:bg-white/[0.02]">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900 dark:text-white">{org.name}</div>
                    <div className="text-xs font-mono text-slate-400">/{org.slug}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {org.owner?.name || 'N/A'}
                    </div>
                    <div className="text-[11px] text-slate-400">{org.owner?.email || '—'}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-xs">{org.workspaceCount}</div>
                    <div className="text-[11px] text-slate-400 truncate max-w-[180px]">
                      {org.workspaces?.map((w) => w.name).join(', ') || 'None'}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center gap-1 text-xs font-bold">
                      <Kanban className="h-3.5 w-3.5 text-indigo-500" />
                      {org.projectCount}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs font-bold">{org.memberCount}</td>
                  <td className="px-6 py-4">
                    <select
                      value={org.plan}
                      onChange={(e) => handlePlanChange(org.id, e.target.value)}
                      className={`rounded-xl border border-black/10 dark:border-white/10 px-2.5 py-1.5 text-[11px] font-black uppercase bg-transparent ${PLAN_BADGE[org.plan]}`}
                    >
                      <option value="FREE" className="text-slate-900">FREE</option>
                      <option value="PRO" className="text-slate-900">PRO</option>
                      <option value="ENTERPRISE" className="text-slate-900">ENTERPRISE</option>
                    </select>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-400">
                    {format(new Date(org.createdAt), 'MMM d, yyyy')}
                  </td>
                </tr>
              ))}
              {organizations.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-10 text-center text-xs text-slate-400">
                    No organizations match your search.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
