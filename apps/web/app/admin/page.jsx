"use client";
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import useWorkspaceStore from '../../store/useWorkspaceStore';
import useAuthStore from '../../store/useAuthStore';
import Swal from 'sweetalert2';
import {
  ShieldCheck,
  LayoutDashboard,
  Building2,
  Layers,
  Users,
  DollarSign,
  Search,
  Lock,
  Loader2,
  LogOut,
  RefreshCw,
  Plus,
  Pencil,
  Trash2,
  X,
  Menu,
  User as UserIcon,
  ChevronDown,
  Camera,
  Save,
} from 'lucide-react';

const PLAN_BADGE = {
  FREE: 'bg-slate-100 text-slate-700 border-slate-200',
  PRO: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ENTERPRISE: 'bg-amber-50 text-amber-700 border-amber-200',
};

export default function SuperAdminPanel() {
  const {
    fetchSuperAdminOverview,
    adminUpdateOrgPlan,
    adminCreateOrg,
    adminUpdateOrg,
    adminDeleteOrg,
  } = useWorkspaceStore();
  const { user, accessToken, fetchMe, updateProfile, logout } = useAuthStore();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'organizations' | 'activity' | 'profile'
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [error, setError] = useState(null);
  const [isForbidden, setIsForbidden] = useState(false);

  // Add / Edit Organization Modal state
  const [orgModalMode, setOrgModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingOrg, setEditingOrg] = useState(null);
  const [form, setForm] = useState({
    name: '',
    description: '',
    plan: 'FREE',
    ownerEmail: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadOverview = async () => {
    setLoading(true);
    setError(null);
    setIsForbidden(false);
    try {
      const res = await fetchSuperAdminOverview();
      setData(res);
    } catch (err) {
      const status = err.response?.status;
      setIsForbidden(status === 401 || status === 403);
      setError(err.response?.data?.message || 'Failed to load Super Admin dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!accessToken) {
      router.push('/login');
      return;
    }
    fetchMe();
    loadOverview();
  }, [accessToken]);

  useEffect(() => {
    if (user) {
      setProfileName(user.name || '');
      setAvatarPreview(user.avatar || '');
    }
  }, [user]);

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    if (!profileName.trim()) return;
    setSavingProfile(true);
    try {
      await updateProfile({ name: profileName.trim() }, avatarFile);
      setAvatarFile(null);
      Swal.fire({
        icon: 'success',
        title: 'Profile Updated!',
        timer: 1400,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: err.response?.data?.message || err.message,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const openCreateModal = () => {
    setEditingOrg(null);
    setForm({ name: '', description: '', plan: 'FREE', ownerEmail: '' });
    setOrgModalMode('create');
  };

  const openEditModal = (org) => {
    setEditingOrg(org);
    setForm({
      name: org.name || '',
      description: org.description || '',
      plan: org.plan || 'FREE',
      ownerEmail: org.owner?.email || '',
    });
    setOrgModalMode('edit');
  };

  const handleSaveOrg = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSubmitting(true);
    try {
      if (orgModalMode === 'create') {
        await adminCreateOrg({
          name: form.name.trim(),
          description: form.description.trim(),
          plan: form.plan,
          ownerEmail: form.ownerEmail.trim() || undefined,
        });
        Swal.fire({ icon: 'success', title: 'Organization Created!', timer: 1400, showConfirmButton: false });
      } else if (orgModalMode === 'edit' && editingOrg) {
        await adminUpdateOrg(editingOrg.id, {
          name: form.name.trim(),
          description: form.description.trim(),
          plan: form.plan,
        });
        Swal.fire({ icon: 'success', title: 'Organization Updated!', timer: 1400, showConfirmButton: false });
      }
      setOrgModalMode(null);
      await loadOverview();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Operation Failed',
        text: err.response?.data?.message || err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteOrg = async (org) => {
    const confirm = await Swal.fire({
      title: `Delete "${org.name}"?`,
      text: 'This will permanently delete the organization and all its workspaces, projects, and tasks.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      confirmButtonText: 'Yes, Delete Organization',
    });
    if (!confirm.isConfirmed) return;

    try {
      await adminDeleteOrg(org.id);
      await loadOverview();
      Swal.fire({ icon: 'success', title: 'Organization Deleted', timer: 1400, showConfirmButton: false });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Delete Failed',
        text: err.response?.data?.message || err.message,
      });
    }
  };

  const handlePlanChange = async (orgId, newPlan) => {
    try {
      await adminUpdateOrgPlan(orgId, newPlan);
      await loadOverview();
      Swal.fire({
        icon: 'success',
        title: `Plan updated to ${newPlan}`,
        timer: 1300,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Update Failed',
        text: err.response?.data?.message || err.message,
      });
    }
  };

  const handleLogout = async () => {
    await logout();
    window.location.href = '/login';
  };

  const stats = data?.stats || {};
  const recentPayments = data?.recentPayments || [];
  const organizations = (data?.organizations || []).filter((org) => {
    const q = search.toLowerCase();
    return (
      org.name.toLowerCase().includes(q) ||
      org.slug.toLowerCase().includes(q) ||
      (org.owner?.email || '').toLowerCase().includes(q)
    );
  });

  const navLinks = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'organizations', label: 'Organizations', icon: Building2, badge: stats.totalOrganizations },
    { id: 'profile', label: 'My Profile', icon: UserIcon },
  ];

  const renderOrganizationsTable = () => (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            All Organizations ({organizations.length})
          </h2>
          <p className="text-xs text-slate-500">
            Create, edit, change subscription plans, or delete tenant organizations
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search org, slug, owner..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white shadow-sm shrink-0 transition-colors"
          >
            <Plus className="h-4 w-4" />
            Add Org
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
            <tr>
              <th className="px-5 py-3.5">Organization</th>
              <th className="px-5 py-3.5">Owner</th>
              <th className="px-5 py-3.5">Workspaces</th>
              <th className="px-5 py-3.5">Team</th>
              <th className="px-5 py-3.5">Plan</th>
              <th className="px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {organizations.map((org) => (
              <tr key={org.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="px-5 py-4">
                  <div className="font-bold text-slate-900">{org.name}</div>
                  <div className="text-xs font-mono text-slate-400">/{org.slug}</div>
                </td>
                <td className="px-5 py-4">
                  <div className="text-xs font-semibold text-slate-800">
                    {org.owner?.name || 'N/A'}
                  </div>
                  <div className="text-[11px] text-slate-500">{org.owner?.email || '—'}</div>
                </td>
                <td className="px-5 py-4">
                  <div className="text-xs font-bold text-slate-800">
                    {org.workspaceCount} hubs • {org.projectCount} boards
                  </div>
                  <div className="text-[11px] text-slate-400 truncate max-w-[170px]">
                    {org.workspaces?.map((w) => w.name).join(', ') || 'No workspaces yet'}
                  </div>
                </td>
                <td className="px-5 py-4">
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700">
                    <Users className="h-3.5 w-3.5 text-emerald-600" />
                    {org.memberCount}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <select
                    value={org.plan}
                    onChange={(e) => handlePlanChange(org.id, e.target.value)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold uppercase ${PLAN_BADGE[org.plan]}`}
                  >
                    <option value="FREE">FREE</option>
                    <option value="PRO">PRO</option>
                    <option value="ENTERPRISE">ENTERPRISE</option>
                  </select>
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(org)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors"
                      title="Edit Organization"
                    >
                      <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteOrg(org)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition-colors"
                      title="Delete Organization"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {organizations.length === 0 && (
              <tr>
                <td colSpan={6} className="px-5 py-12 text-center text-xs text-slate-400">
                  No organizations found. Click &quot;Add Org&quot; to create one.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* White Dedicated Super Admin Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Brand */}
          <div className="h-16 px-5 border-b border-slate-100 flex items-center justify-between">
            <Link href="/" className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-black text-slate-900 leading-none">TeamHub</div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-indigo-600 mt-1">
                  Super Admin
                </div>
              </div>
            </Link>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Sidebar Links */}
          <div className="p-4 space-y-1.5">
            <div className="px-3 mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Platform Control
            </div>
            {navLinks.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-bold transition-all ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <item.icon className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                    {item.label}
                  </span>
                  {item.badge !== undefined && (
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-black text-indigo-700">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}

            <div className="pt-4 mt-4 border-t border-slate-100">
              <button
                onClick={openCreateModal}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 py-2.5 px-3 text-xs font-bold text-white shadow-sm transition-colors"
              >
                <Plus className="h-4 w-4" />
                Add Organization
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-100 bg-slate-50/70 space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <div className="h-8 w-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xs">
              {(user?.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-900 truncate">{user?.name || 'Super Admin'}</div>
              <div className="text-[10px] text-slate-500 truncate">{user?.email}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-red-50 hover:border-red-200 hover:text-red-600 py-2 text-xs font-bold text-slate-600 transition-colors"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-600"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-lg font-black text-slate-900 capitalize">
              {activeTab === 'overview' && 'Platform Overview'}
              {activeTab === 'organizations' && 'Organization Management'}
              {activeTab === 'profile' && 'Super Admin Profile'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-600"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Refresh
            </button>
            <button
              onClick={openCreateModal}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              New Organization
            </button>

            {/* Profile Dropdown */}
            <div className="relative">
              <button
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1.5 transition-colors"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || 'Admin'}
                    className="h-7 w-7 rounded-full object-cover border border-slate-200"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-xs">
                    {(user?.name || 'A').charAt(0).toUpperCase()}
                  </div>
                )}
                <span className="hidden md:inline text-xs font-bold text-slate-800 max-w-[120px] truncate">
                  {user?.name || 'Super Admin'}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setProfileMenuOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white shadow-xl py-2 z-50">
                    <div className="px-4 py-2.5 border-b border-slate-100">
                      <div className="text-xs font-bold text-slate-900 truncate">
                        {user?.name || 'Super Admin'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                    </div>
                    <button
                      onClick={() => {
                        setActiveTab('profile');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
                    >
                      <UserIcon className="h-4 w-4 text-indigo-600" />
                      Update Profile
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Body */}
        <main className="p-6 max-w-7xl w-full mx-auto space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-32">
              <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-red-200 bg-white p-12 text-center max-w-lg mx-auto mt-10 shadow-sm">
              <Lock className="h-12 w-12 text-red-500 mx-auto mb-3" />
              <h2 className="text-xl font-black text-slate-900">
                {isForbidden ? 'Super Admin Access Only' : 'Could Not Load Dashboard'}
              </h2>
              <p className="text-sm text-slate-500 mt-2">{error}</p>
              <div className="mt-6 flex items-center justify-center gap-3">
                {!isForbidden && (
                  <button
                    onClick={loadOverview}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-bold text-white"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try Again
                  </button>
                )}
                <Link
                  href="/workspaces"
                  className="inline-flex rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-5 py-2.5 text-xs font-bold text-slate-700"
                >
                  Go to My Workspaces
                </Link>
              </div>
            </div>
          ) : (
            <>
              {/* KPI Cards (shown on Overview) */}
              {activeTab === 'overview' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {[
                    {
                      label: 'Total Organizations',
                      value: stats.totalOrganizations || 0,
                      sub: `${stats.planBreakdown?.PRO || 0} Pro • ${stats.planBreakdown?.ENTERPRISE || 0} Enterprise`,
                      icon: Building2,
                      bg: 'bg-indigo-50 text-indigo-600',
                    },
                    {
                      label: 'Total Team Users',
                      value: stats.totalUsers || 0,
                      sub: 'Registered platform members',
                      icon: Users,
                      bg: 'bg-emerald-50 text-emerald-600',
                    },
                    {
                      label: 'Active Workspaces',
                      value: stats.totalWorkspaces || 0,
                      sub: `${stats.totalProjects || 0} Project Boards`,
                      icon: Layers,
                      bg: 'bg-sky-50 text-sky-600',
                    },
                    {
                      label: 'Estimated MRR',
                      value: `$${stats.estimatedMRR || 0}`,
                      sub: `$${stats.collectedRevenue || 0} total collected`,
                      icon: DollarSign,
                      bg: 'bg-amber-50 text-amber-600',
                    },
                  ].map((card) => (
                    <div
                      key={card.label}
                      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${card.bg}`}>
                          <card.icon className="h-5 w-5" />
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                          Live
                        </span>
                      </div>
                      <div className="mt-4">
                        <div className="text-3xl font-black text-slate-900">{card.value}</div>
                        <div className="text-xs font-bold text-slate-600 mt-0.5">{card.label}</div>
                        <div className="text-[11px] text-slate-400 mt-1">{card.sub}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Organizations Table (Overview + Organizations tab) */}
              {(activeTab === 'overview' || activeTab === 'organizations') &&
                renderOrganizationsTable()}

              {/* Recent Paid Subscriptions / Gateway Transactions (Overview) */}
              {activeTab === 'overview' && (
                <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
                  <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Recent Gateway Payments ({recentPayments.length})
                      </h2>
                      <p className="text-xs text-slate-500">
                        Verified subscription upgrades across all tenant organizations
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-black text-emerald-700">
                      Collected: ${stats.collectedRevenue || 0}.00
                    </span>
                  </div>
                  {recentPayments.length === 0 ? (
                    <p className="p-6 text-xs text-slate-400 text-center">
                      No gateway payments recorded yet.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-100">
                          <tr>
                            <th className="px-5 py-3">Transaction ID</th>
                            <th className="px-5 py-3">Organization</th>
                            <th className="px-5 py-3">Paid By</th>
                            <th className="px-5 py-3">Plan</th>
                            <th className="px-5 py-3">Amount</th>
                            <th className="px-5 py-3">Method</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {recentPayments.map((p) => (
                            <tr key={p.id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3 font-mono text-slate-600">
                                {p.transactionId || p.sessionId}
                              </td>
                              <td className="px-5 py-3 font-bold text-slate-900">
                                {p.organization?.name}
                              </td>
                              <td className="px-5 py-3 text-slate-600">{p.user?.email}</td>
                              <td className="px-5 py-3 font-black text-indigo-600">{p.plan}</td>
                              <td className="px-5 py-3 font-bold text-emerald-700">${p.amount}.00</td>
                              <td className="px-5 py-3 text-slate-500">
                                {p.paymentMethod || p.provider}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* Super Admin Profile Tab */}
              {activeTab === 'profile' && (
                <div className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-xs">
                  <div className="mb-6">
                    <h2 className="text-lg font-black text-slate-900">Profile Settings</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Update your Super Admin display name and profile picture.
                    </p>
                  </div>

                  <form onSubmit={handleUpdateProfile} className="space-y-6">
                    {/* Avatar Picker */}
                    <div className="flex items-center gap-5">
                      <div className="relative">
                        {avatarPreview ? (
                          <img
                            src={avatarPreview}
                            alt="Avatar"
                            className="h-20 w-20 rounded-2xl object-cover border border-slate-200 shadow-xs"
                          />
                        ) : (
                          <div className="h-20 w-20 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-black text-2xl">
                            {(profileName || 'A').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <label className="absolute -bottom-2 -right-2 h-8 w-8 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center cursor-pointer shadow-md">
                          <Camera className="h-4 w-4" />
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleAvatarChange}
                            className="hidden"
                          />
                        </label>
                      </div>
                      <div>
                        <div className="text-sm font-bold text-slate-900">{user?.name}</div>
                        <div className="text-xs text-slate-500">{user?.email}</div>
                        <span className="inline-block mt-1.5 rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-indigo-700">
                          Global Super Admin
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs font-bold uppercase text-slate-500">
                          Full Name
                        </label>
                        <input
                          type="text"
                          required
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold uppercase text-slate-500">
                          Email Address
                        </label>
                        <input
                          type="email"
                          disabled
                          value={user?.email || ''}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 px-4 py-2.5 text-xs font-bold text-red-600 transition-colors"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>

                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm disabled:opacity-50"
                      >
                        {savingProfile ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Save className="h-4 w-4" />
                        )}
                        {savingProfile ? 'Saving...' : 'Save Profile'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Add / Edit Organization Modal */}
      {orgModalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-black text-slate-900">
                {orgModalMode === 'create' ? 'Add New Organization' : 'Edit Organization'}
              </h3>
              <button
                onClick={() => setOrgModalMode(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveOrg} className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase text-slate-500">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Vertex Systems Ltd."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Short organization overview..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-bold uppercase text-slate-500">
                  Subscription Plan
                </label>
                <select
                  value={form.plan}
                  onChange={(e) => setForm({ ...form, plan: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-bold text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                >
                  <option value="FREE">FREE ($0/mo)</option>
                  <option value="PRO">PRO ($29/mo)</option>
                  <option value="ENTERPRISE">ENTERPRISE ($99/mo)</option>
                </select>
              </div>

              {orgModalMode === 'create' && (
                <div>
                  <label className="text-xs font-bold uppercase text-slate-500">
                    Owner Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={form.ownerEmail}
                    onChange={(e) => setForm({ ...form, ownerEmail: e.target.value })}
                    placeholder="Assign to an existing user email (or leave blank)"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOrgModalMode(null)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-indigo-600 hover:bg-indigo-700 px-5 py-2 text-sm font-bold text-white disabled:opacity-50"
                >
                  {submitting
                    ? 'Saving...'
                    : orgModalMode === 'create'
                    ? 'Create Organization'
                    : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
