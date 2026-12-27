"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import useAuthStore from '../store/useAuthStore';
import {
  Building2,
  Layers,
  Kanban,
  BarChart3,
  Activity,
  Paperclip,
  MessageSquare,
  ShieldCheck,
  Check,
  ArrowRight,
  Sparkles,
  Target,
  Clock,
  Users,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  Zap,
  Search,
  Plus,
} from 'lucide-react';

const PRODUCT_TABS = [
  {
    id: 'boards',
    label: 'Kanban Boards',
    icon: Kanban,
    headline: 'Visualize every sprint from To Do to Done',
    description:
      'Give software, design, and business teams flexible Kanban boards with issue keys, priority badges, deadlines, and drag-and-drop workflows.',
  },
  {
    id: 'analytics',
    label: 'Reports & Workload',
    icon: BarChart3,
    headline: 'Spot bottlenecks with real-time team analytics',
    description:
      'Track sprint completion rates, overdue tasks, status distribution, and individual member workload from a single live dashboard.',
  },
  {
    id: 'collaboration',
    label: 'Team Collaboration',
    icon: MessageSquare,
    headline: 'Keep context inside the ticket, not lost in chat',
    description:
      'Discuss work in threaded task comments, upload specs & files via Cloudinary, broadcast @mention announcements, and audit every change.',
  },
  {
    id: 'ai',
    label: 'AI Task Assistant',
    icon: Sparkles,
    headline: 'Turn a 5-word title into a complete spec with AI',
    description:
      'Powered by Google Gemini to auto-generate acceptance criteria, structured descriptions, and smart priority recommendations in one click.',
  },
];

const KANBAN_PREVIEW = [
  {
    col: 'TO DO',
    badgeBg: 'bg-[#DFE1E6] text-[#42526E]',
    count: 2,
    cards: [
      {
        key: 'SAAS-104',
        title: 'Configure organization-level RBAC middleware',
        tag: 'SECURITY',
        tagColor: 'bg-[#EAE6FF] text-[#403294]',
        priority: 'HIGH',
        priorityColor: 'text-[#DE350B]',
        comments: 3,
        files: 1,
        due: 'Tomorrow',
        seed: 'Sarah',
      },
      {
        key: 'PORTAL-18',
        title: 'Onboarding flow for invited workspace members',
        tag: 'ONBOARDING',
        tagColor: 'bg-[#DEEBFF] text-[#0747A6]',
        priority: 'MEDIUM',
        priorityColor: 'text-[#FF8B00]',
        comments: 1,
        files: 0,
        due: 'Dec 28',
        seed: 'Arif',
      },
    ],
  },
  {
    col: 'IN PROGRESS',
    badgeBg: 'bg-[#DEEBFF] text-[#0052CC]',
    count: 2,
    cards: [
      {
        key: 'SAAS-102',
        title: 'Implement real-time Socket.io workspace rooms',
        tag: 'CORE ENGINE',
        tagColor: 'bg-[#DEEBFF] text-[#0747A6]',
        priority: 'URGENT',
        priorityColor: 'text-[#DE350B]',
        comments: 5,
        files: 2,
        due: 'Today',
        seed: 'John',
        aiAssisted: true,
      },
      {
        key: 'BILL-09',
        title: 'Enforce Free & Pro subscription member quotas',
        tag: 'BILLING',
        tagColor: 'bg-[#FFF0B3] text-[#172B4D]',
        priority: 'HIGH',
        priorityColor: 'text-[#DE350B]',
        comments: 2,
        files: 1,
        due: 'Dec 26',
        seed: 'Nadia',
      },
    ],
  },
  {
    col: 'IN REVIEW',
    badgeBg: 'bg-[#FFF0B3] text-[#974F0C]',
    count: 1,
    cards: [
      {
        key: 'SAAS-99',
        title: 'Cloudinary streaming upload for PDFs & images',
        tag: 'STORAGE',
        tagColor: 'bg-[#E3FCEF] text-[#006644]',
        priority: 'MEDIUM',
        priorityColor: 'text-[#FF8B00]',
        comments: 4,
        files: 3,
        due: 'In Review',
        seed: 'Nadia',
      },
    ],
  },
  {
    col: 'DONE',
    badgeBg: 'bg-[#E3FCEF] text-[#006644]',
    count: 2,
    cards: [
      {
        key: 'SAAS-95',
        title: 'Multi-tenant Organization & Workspace schema',
        tag: 'ARCHITECTURE',
        tagColor: 'bg-[#E3FCEF] text-[#006644]',
        priority: 'HIGH',
        priorityColor: 'text-[#006644]',
        comments: 6,
        files: 2,
        due: 'Done',
        seed: 'Sarah',
      },
      {
        key: 'PORTAL-12',
        title: 'Token-based email invitation & auto-join flow',
        tag: 'AUTH',
        tagColor: 'bg-[#DEEBFF] text-[#0747A6]',
        priority: 'MEDIUM',
        priorityColor: 'text-[#006644]',
        comments: 2,
        files: 0,
        due: 'Done',
        seed: 'John',
      },
    ],
  },
];

const TEAM_SOLUTIONS = [
  {
    team: 'Software Engineering',
    badge: 'DEV',
    color: 'bg-[#DEEBFF] text-[#0052CC]',
    desc: 'Break epics into sprint tasks, track blockers across To Do → In Review → Done, and keep technical specs attached to issues.',
    items: ['Issue keys & Kanban columns', 'AI acceptance criteria generator', 'Real-time status updates'],
  },
  {
    team: 'Product & Design',
    badge: 'PRODUCT',
    color: 'bg-[#EAE6FF] text-[#403294]',
    desc: 'Align Q1–Q4 strategic goals with milestones, attach UI wireframes, and gather feedback directly on design tasks.',
    items: ['Goal & milestone progress bars', 'Cloudinary image/PDF previews', 'Threaded design discussions'],
  },
  {
    team: 'Marketing & Operations',
    badge: 'OPS',
    color: 'bg-[#E3FCEF] text-[#006644]',
    desc: 'Coordinate launch campaigns across separate workspaces, broadcast pinned announcements, and export CSV reports.',
    items: ['Pinned @mention announcements', 'Deadline & overdue tracking', '1-click CSV analytics export'],
  },
];

const FEATURES = [
  {
    title: 'Multi-Tenant Organizations',
    desc: 'Isolate every company with its own tenant slug, subscription plan, and strict Owner / Admin / Member roles.',
    icon: Building2,
    accent: 'bg-[#DEEBFF] text-[#0052CC]',
  },
  {
    title: 'Department Workspaces',
    desc: 'Create dedicated workspaces for Engineering, Product, Marketing, or external clients under one organization.',
    icon: Layers,
    accent: 'bg-[#EAE6FF] text-[#403294]',
  },
  {
    title: 'Jira-Style Kanban Boards',
    desc: 'Drag-and-drop issue cards across workflow stages with priority badges, assignees, and due-date alerts.',
    icon: Kanban,
    accent: 'bg-[#E3FCEF] text-[#006644]',
  },
  {
    title: 'Comments & Attachments',
    desc: 'Keep specs, screenshots, PDFs, and team discussions attached directly to the work item.',
    icon: Paperclip,
    accent: 'bg-[#FFF0B3] text-[#974F0C]',
  },
  {
    title: 'Complete Audit & Activity Trail',
    desc: 'Every task move, assignment, comment, and file upload is logged chronologically for full accountability.',
    icon: Activity,
    accent: 'bg-[#FFEBE6] text-[#BF2600]',
  },
  {
    title: 'Velocity & Workload Reports',
    desc: 'Measure weekly delivery trends, completion percentages, overdue risks, and per-member task distribution.',
    icon: BarChart3,
    accent: 'bg-[#DEEBFF] text-[#0052CC]',
  },
];

const PLANS = [
  {
    id: 'FREE',
    name: 'Free',
    price: '$0',
    period: 'forever',
    subtitle: 'Free for up to 10 users',
    tagline: 'Everything small teams need to plan, track, and ship work together.',
    highlight: false,
    cta: 'Get it free',
    features: [
      '1 Organization (Multi-tenant)',
      'Up to 10 team members',
      'Kanban project boards & Goals',
      'Task assignments, deadlines & comments',
      'Activity logs & basic team analytics',
    ],
  },
  {
    id: 'PRO',
    name: 'Standard / Pro',
    price: '$29',
    period: 'per org / month',
    subtitle: 'Scale across multiple teams',
    tagline: 'For growing companies running multiple departments and complex workflows.',
    highlight: true,
    badge: 'MOST POPULAR',
    cta: 'Start Pro trial',
    features: [
      'Unlimited Workspaces & Project Boards',
      'Unlimited team members & email invites',
      'Cloudinary file attachments (up to 10 MB)',
      'AI task description & priority generator',
      'Member workload & CSV analytics export',
      'Granular Org & Workspace RBAC',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    price: '$99',
    period: 'per org / month',
    subtitle: 'Global scale & governance',
    tagline: 'For organizations requiring multi-tenant governance, audit trails, and SLA.',
    highlight: false,
    cta: 'Choose Enterprise',
    features: [
      'Multiple Organizations under one account',
      'Strict tenant isolation & full audit logs',
      '3-tier Role Hierarchy (Owner / Admin / Member)',
      'Real-time Socket.io collaboration rooms',
      'Priority support & everything in Pro',
    ],
  },
];

export default function LandingPage() {
  const { accessToken, user } = useAuthStore();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('boards');
  const [quickEmail, setQuickEmail] = useState('');

  const handleQuickStart = (e) => {
    e.preventDefault();
    const query = quickEmail.trim()
      ? `?plan=FREE&email=${encodeURIComponent(quickEmail.trim())}`
      : '?plan=FREE';
    router.push(`/register${query}`);
  };

  const currentTabInfo = PRODUCT_TABS.find((t) => t.id === activeTab) || PRODUCT_TABS[0];

  return (
    <div className="min-h-screen bg-white text-[#172B4D] selection:bg-[#DEEBFF] selection:text-[#0052CC]">
      {/* Top Announcement Strip (Atlassian style) */}
      <div className="bg-[#091E42] text-white text-xs py-2 px-4 text-center font-medium">
        <span className="inline-flex items-center gap-2">
          <span className="rounded bg-[#0052CC] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider">
            NEW
          </span>
          <span>
            TeamHub AI + Multi-Tenant Workspaces are live — generate specs &amp; manage every team in one place.
          </span>
          <a href="#pricing" className="underline font-bold text-[#4C9AFF] hover:text-white ml-1">
            Get started free →
          </a>
        </span>
      </div>

      {/* Jira-Style White Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#DFE1E6] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5 group">
              {/* Jira-inspired Blue Geometric Diamond/Chevron Mark */}
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0052CC] text-white shadow-sm group-hover:bg-[#0747A6] transition-colors">
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M11.53 2c0 2.4 1.97 4.35 4.35 4.35h1.78v1.7c0 2.4 1.94 4.34 4.34 4.35V2.84a.84.84 0 0 0-.84-.84H11.53zM6.77 6.8a4.36 4.36 0 0 0 4.34 4.34h1.8v1.72a4.36 4.36 0 0 0 4.34 4.34V7.63a.84.84 0 0 0-.83-.83H6.77zM2 11.6c0 2.4 1.95 4.34 4.35 4.35h1.78v1.71c.01 2.39 1.95 4.34 4.34 4.34v-9.57a.84.84 0 0 0-.84-.83H2z" />
                </svg>
              </div>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black tracking-tight text-[#172B4D]">TeamHub</span>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0052CC]">
                  Software
                </span>
              </div>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-[#42526E]">
              <a href="#product-tour" className="hover:text-[#0052CC] transition-colors">
                Product
              </a>
              <a href="#solutions" className="hover:text-[#0052CC] transition-colors">
                Teams &amp; Solutions
              </a>
              <a href="#features" className="hover:text-[#0052CC] transition-colors">
                Features
              </a>
              <a href="#pricing" className="hover:text-[#0052CC] transition-colors">
                Pricing
              </a>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {accessToken ? (
              <Link
                href={user?.role === 'ADMIN' ? '/admin' : '/workspaces'}
                className="inline-flex items-center gap-2 rounded-md bg-[#0052CC] hover:bg-[#0747A6] px-4 py-2 text-sm font-bold text-white shadow-sm transition-all"
              >
                {user?.role === 'ADMIN' ? 'Super Admin Console' : 'Go to Workspaces'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-md px-3.5 py-2 text-sm font-bold text-[#0052CC] hover:bg-[#DEEBFF]/60 transition-colors"
                >
                  Log in
                </Link>
                <Link
                  href="/register?plan=FREE"
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#0052CC] hover:bg-[#0747A6] px-4 py-2 text-sm font-bold text-white shadow-sm transition-all"
                >
                  Get it free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section — Jira Clean Split + Work Email Signup */}
      <section className="relative overflow-hidden bg-gradient-to-b from-[#F4F5F7] via-[#F8FAFC] to-white pt-14 pb-20 px-4 sm:px-6 lg:px-8 border-b border-[#DFE1E6]">
        <div className="mx-auto max-w-7xl">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#DEEBFF] px-3.5 py-1 text-xs font-bold text-[#0052CC] mb-5">
              <Zap className="h-3.5 w-3.5" />
              #1 Multi-Tenant Project &amp; Issue Tracking Platform
            </div>

            <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-[#172B4D] leading-[1.08]">
              Great outcomes{' '}
              <span className="text-[#0052CC] underline decoration-[#4C9AFF]/40 decoration-4 underline-offset-8">
                start
              </span>{' '}
              with TeamHub
            </h1>

            <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-[#42526E] leading-relaxed font-medium">
              The only project management tool you need to plan, track, and release world-class work across every department, workspace, and team.
            </p>

            {/* Jira-style Inline Work Email Capture Form */}
            <form
              onSubmit={handleQuickStart}
              className="mt-8 mx-auto flex max-w-xl flex-col sm:flex-row items-center gap-2.5"
            >
              <input
                type="email"
                value={quickEmail}
                onChange={(e) => setQuickEmail(e.target.value)}
                placeholder="Enter your work email"
                className="w-full flex-1 rounded-md border-2 border-[#DFE1E6] bg-white px-4 py-3 text-sm font-medium text-[#172B4D] placeholder-[#7A869A] focus:border-[#0052CC] focus:outline-none transition-colors"
              />
              <button
                type="submit"
                className="w-full sm:w-auto shrink-0 inline-flex items-center justify-center gap-2 rounded-md bg-[#0052CC] hover:bg-[#0747A6] px-6 py-3.5 text-sm font-bold text-white shadow-md transition-all"
              >
                Sign up — it&apos;s free
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs text-[#5E6C84] font-medium">
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#36B37E]" /> Free forever for up to 10 users
              </span>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#36B37E]" /> Multi-workspace ready
              </span>
              <Link href="/login" className="font-bold text-[#0052CC] hover:underline">
                Try live demo account →
              </Link>
            </div>
          </div>

          {/* Interactive Jira-Style Tabbed Product Window */}
          <div id="product-tour" className="mt-12">
            {/* Tab Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2 mb-6">
              {PRODUCT_TABS.map((tab) => {
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-bold transition-all ${
                      active
                        ? 'bg-[#0052CC] text-white shadow-md'
                        : 'bg-white text-[#42526E] border border-[#DFE1E6] hover:bg-[#EBECF0]'
                    }`}
                  >
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {/* Tab Caption */}
            <div className="text-center max-w-2xl mx-auto mb-6">
              <h3 className="text-lg font-bold text-[#172B4D]">{currentTabInfo.headline}</h3>
              <p className="text-sm text-[#5E6C84] mt-1">{currentTabInfo.description}</p>
            </div>

            {/* Authentic Jira App Frame Mockup */}
            <div className="rounded-xl border border-[#DFE1E6] bg-white shadow-2xl shadow-[#091E42]/10 overflow-hidden">
              {/* Mock App Top Bar */}
              <div className="flex items-center justify-between border-b border-[#DFE1E6] bg-[#FAFBFC] px-4 py-2.5">
                <div className="flex items-center gap-3">
                  <div className="flex gap-1.5">
                    <span className="h-3 w-3 rounded-full bg-[#FF5630]" />
                    <span className="h-3 w-3 rounded-full bg-[#FFAB00]" />
                    <span className="h-3 w-3 rounded-full bg-[#36B37E]" />
                  </div>
                  <div className="h-4 w-[1px] bg-[#DFE1E6]" />
                  <span className="text-xs font-bold text-[#5E6C84]">
                    Acme Corp / <strong className="text-[#172B4D]">Engineering &amp; Product</strong> /{' '}
                    <span className="text-[#0052CC]">SaaS Platform v2.0</span>
                  </span>
                </div>
                <div className="hidden sm:flex items-center gap-2">
                  <div className="flex items-center gap-1.5 rounded-md border border-[#DFE1E6] bg-white px-2.5 py-1 text-xs text-[#7A869A]">
                    <Search className="h-3.5 w-3.5" />
                    <span>Search board (Ctrl+K)</span>
                  </div>
                  <Link
                    href="/register?plan=FREE"
                    className="inline-flex items-center gap-1 rounded-md bg-[#0052CC] px-2.5 py-1 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" /> Create
                  </Link>
                </div>
              </div>

              {/* Tab 1: Kanban Board View */}
              {activeTab === 'boards' && (
                <div className="p-4 sm:p-6 bg-white">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#5E6C84]">
                        PROJECTS / SAAS-BOARD
                      </div>
                      <h4 className="text-xl font-black text-[#172B4D]">Sprint 14 — Multi-Tenant Launch</h4>
                    </div>
                    <div className="flex items-center -space-x-2">
                      {['Sarah', 'John', 'Nadia', 'Arif'].map((seed) => (
                        <img
                          key={seed}
                          src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${seed}`}
                          alt={seed}
                          className="h-8 w-8 rounded-full border-2 border-white bg-[#F4F5F7]"
                        />
                      ))}
                      <span className="ml-4 inline-flex items-center rounded-md bg-[#DEEBFF] px-2.5 py-1 text-xs font-bold text-[#0052CC]">
                        PRO Workspace
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {KANBAN_PREVIEW.map((column) => (
                      <div
                        key={column.col}
                        className="rounded-lg bg-[#F4F5F7] p-3 flex flex-col gap-2.5 min-h-[290px]"
                      >
                        <div className="flex items-center justify-between px-1">
                          <span
                            className={`rounded px-2 py-0.5 text-[11px] font-black tracking-wider ${column.badgeBg}`}
                          >
                            {column.col}
                          </span>
                          <span className="text-xs font-bold text-[#5E6C84]">{column.count}</span>
                        </div>

                        {column.cards.map((card) => (
                          <div
                            key={card.key}
                            className="rounded-md bg-white p-3.5 shadow-sm border border-[#DFE1E6] hover:border-[#4C9AFF] transition-all space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-extrabold ${card.tagColor}`}
                              >
                                {card.tag}
                              </span>
                              {card.aiAssisted && (
                                <span className="inline-flex items-center gap-1 rounded bg-[#EAE6FF] px-1.5 py-0.5 text-[10px] font-bold text-[#403294]">
                                  <Sparkles className="h-2.5 w-2.5" /> AI
                                </span>
                              )}
                            </div>

                            <p className="text-xs sm:text-sm font-semibold text-[#172B4D] leading-snug">
                              {card.title}
                            </p>

                            <div className="flex items-center justify-between pt-1 text-[11px] text-[#5E6C84]">
                              <div className="flex items-center gap-2">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#0052CC]" />
                                <span className="font-bold text-[#42526E]">{card.key}</span>
                                <span className={`font-black text-[10px] ${card.priorityColor}`}>
                                  {card.priority}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-0.5">
                                  <MessageSquare className="h-3 w-3" /> {card.comments}
                                </span>
                                {card.files > 0 && (
                                  <span className="inline-flex items-center gap-0.5">
                                    <Paperclip className="h-3 w-3" /> {card.files}
                                  </span>
                                )}
                                <img
                                  src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${card.seed}`}
                                  alt={card.seed}
                                  className="h-5 w-5 rounded-full bg-[#F4F5F7]"
                                />
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 2: Analytics & Workload View */}
              {activeTab === 'analytics' && (
                <div className="p-6 bg-[#FAFBFC] grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="lg:col-span-2 rounded-lg border border-[#DFE1E6] bg-white p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <span className="text-[11px] font-bold uppercase text-[#5E6C84]">
                          WORKSPACE VELOCITY
                        </span>
                        <h4 className="text-base font-black text-[#172B4D]">
                          Team Member Workload &amp; Completion Rate
                        </h4>
                      </div>
                      <span className="rounded bg-[#E3FCEF] px-2.5 py-1 text-xs font-bold text-[#006644]">
                        84% On Track
                      </span>
                    </div>
                    <div className="space-y-4">
                      {[
                        { name: 'Sarah Ahmed (Lead)', done: 8, total: 10, pct: 80, color: 'bg-[#0052CC]' },
                        { name: 'Nadia Rahman (Backend)', done: 7, total: 8, pct: 88, color: 'bg-[#36B37E]' },
                        { name: 'John Doe (Frontend)', done: 5, total: 7, pct: 71, color: 'bg-[#6554C0]' },
                        { name: 'Arif Hasan (Product Design)', done: 6, total: 6, pct: 100, color: 'bg-[#00B8D9]' },
                      ].map((m) => (
                        <div key={m.name}>
                          <div className="flex justify-between text-xs font-bold text-[#172B4D] mb-1">
                            <span>{m.name}</span>
                            <span className="text-[#5E6C84]">
                              {m.done}/{m.total} issues done ({m.pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-[#EBECF0] overflow-hidden">
                            <div className={`h-full rounded-full ${m.color}`} style={{ width: `${m.pct}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Active Project Boards', val: '5 Boards', sub: 'Across 2 Workspaces', bg: 'bg-[#DEEBFF] text-[#0052CC]' },
                      { label: 'Completed This Week', val: '18 Issues', sub: '+24% vs last sprint', bg: 'bg-[#E3FCEF] text-[#006644]' },
                      { label: 'Overdue Alerts', val: '2 Issues', sub: 'Flagged automatically', bg: 'bg-[#FFEBE6] text-[#BF2600]' },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-lg border border-[#DFE1E6] bg-white p-4">
                        <span className={`inline-block rounded px-2 py-0.5 text-[10px] font-black uppercase ${stat.bg}`}>
                          {stat.label}
                        </span>
                        <div className="text-2xl font-black text-[#172B4D] mt-2">{stat.val}</div>
                        <div className="text-xs text-[#5E6C84]">{stat.sub}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Tab 3: Collaboration View */}
              {activeTab === 'collaboration' && (
                <div className="p-6 bg-[#FAFBFC] grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="rounded-lg border border-[#DFE1E6] bg-white p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-[#DEEBFF] px-2 py-0.5 text-xs font-bold text-[#0052CC]">
                        SAAS-102 • COMMENTS &amp; FILES
                      </span>
                      <span className="text-xs text-[#5E6C84]">Live via Socket.io</span>
                    </div>
                    <h4 className="text-base font-bold text-[#172B4D]">
                      Implement real-time Socket.io workspace rooms
                    </h4>
                    <div className="rounded-md bg-[#F4F5F7] p-3 text-xs text-[#172B4D]">
                      <strong>John Doe:</strong> Room isolation (`workspace_id`) is verified! Uploading the architecture diagram below.
                    </div>
                    <div className="flex items-center justify-between rounded-md border border-[#DFE1E6] px-3 py-2 text-xs">
                      <span className="inline-flex items-center gap-2 font-bold text-[#0052CC]">
                        <Paperclip className="h-3.5 w-3.5" /> SaaS-Architecture-Spec.pdf
                      </span>
                      <span className="text-[#5E6C84]">245 KB • Cloudinary</span>
                    </div>
                  </div>

                  <div className="rounded-lg border border-[#DFE1E6] bg-white p-5 space-y-3">
                    <span className="rounded bg-[#EAE6FF] px-2 py-0.5 text-xs font-bold text-[#403294]">
                      AUDIT &amp; ACTIVITY LOG
                    </span>
                    <div className="space-y-2.5 text-xs text-[#42526E]">
                      <div className="flex justify-between border-b border-[#F4F5F7] pb-2">
                        <span><strong>Sarah Ahmed</strong> moved <strong>SAAS-95</strong> to DONE</span>
                        <span className="text-[#7A869A]">2m ago</span>
                      </div>
                      <div className="flex justify-between border-b border-[#F4F5F7] pb-2">
                        <span><strong>Arif Hasan</strong> attached <strong>Kanban-Wireframe.png</strong></span>
                        <span className="text-[#7A869A]">14m ago</span>
                      </div>
                      <div className="flex justify-between">
                        <span><strong>Nadia Rahman</strong> invited <strong>alex@company.com</strong></span>
                        <span className="text-[#7A869A]">1h ago</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Tab 4: AI Assistant View */}
              {activeTab === 'ai' && (
                <div className="p-6 bg-[#FAFBFC]">
                  <div className="max-w-2xl mx-auto rounded-lg border border-[#DFE1E6] bg-white p-6 space-y-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAE6FF] px-3 py-1 text-xs font-bold text-[#403294]">
                        <Sparkles className="h-3.5 w-3.5" /> TeamHub Intelligence (Gemini AI)
                      </span>
                      <span className="rounded bg-[#FFEBE6] px-2 py-0.5 text-[11px] font-black text-[#BF2600]">
                        Auto-Priority: HIGH
                      </span>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase text-[#5E6C84]">Input Title</div>
                      <div className="mt-1 rounded-md border border-[#DFE1E6] bg-[#F4F5F7] px-3 py-2 text-sm font-bold text-[#172B4D]">
                        Add Stripe webhook handler for Pro plan upgrades
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] font-bold uppercase text-[#5E6C84]">
                        AI-Generated Specification &amp; Acceptance Criteria
                      </div>
                      <div className="mt-1 rounded-md border border-[#B3D4FF] bg-[#DEEBFF]/30 p-3.5 text-xs text-[#172B4D] space-y-1.5 leading-relaxed">
                        <p>
                          Implement a secure webhook endpoint to process Stripe subscription events and automatically upgrade Organization plan tiers.
                        </p>
                        <ul className="list-disc pl-4 font-medium">
                          <li>Verify Stripe webhook signature before processing payload</li>
                          <li>Update Organization plan to PRO/ENTERPRISE in PostgreSQL</li>
                          <li>Record billing event in workspace Activity Logs</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Solutions Across Every Team (Jira Templates Section) */}
      <section id="solutions" className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="mx-auto max-w-7xl">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-black uppercase tracking-widest text-[#0052CC]">
              BUILT FOR EVERY TEAM
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-[#172B4D]">
              All your teams—aligned in one multi-tenant workspace
            </h2>
            <p className="mt-3 text-base text-[#42526E]">
              Create separate workspaces for every department while giving leadership unified visibility across the organization.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TEAM_SOLUTIONS.map((sol) => (
              <div
                key={sol.team}
                className="rounded-xl border border-[#DFE1E6] bg-[#FAFBFC] hover:bg-white hover:shadow-xl hover:border-[#4C9AFF] transition-all p-7 flex flex-col justify-between"
              >
                <div>
                  <span className={`inline-block rounded px-2.5 py-1 text-[11px] font-black uppercase ${sol.color}`}>
                    {sol.badge}
                  </span>
                  <h3 className="mt-4 text-xl font-black text-[#172B4D]">{sol.team}</h3>
                  <p className="mt-2 text-sm text-[#42526E] leading-relaxed">{sol.desc}</p>

                  <ul className="mt-5 space-y-2 border-t border-[#DFE1E6] pt-4">
                    {sol.items.map((it) => (
                      <li key={it} className="flex items-center gap-2 text-xs font-bold text-[#172B4D]">
                        <Check className="h-4 w-4 text-[#0052CC]" />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/register?plan=FREE"
                  className="mt-6 inline-flex items-center gap-1 text-sm font-bold text-[#0052CC] hover:underline"
                >
                  Try {sol.team} workspace <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise Capabilities Grid */}
      <section id="features" className="py-20 px-4 sm:px-6 lg:px-8 bg-[#F4F5F7] border-y border-[#DFE1E6]">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-black uppercase tracking-widest text-[#0052CC]">
              PLATFORM CAPABILITIES
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-[#172B4D]">
              Plan, track, collaborate, and ship faster
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="rounded-xl border border-[#DFE1E6] bg-white p-6 shadow-sm hover:shadow-md transition-all"
              >
                <div className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-lg ${f.accent}`}>
                  <f.icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-extrabold text-[#172B4D]">{f.title}</h3>
                <p className="mt-2 text-sm text-[#42526E] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Jira-Style Pricing Section */}
      <section id="pricing" className="py-24 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-black uppercase tracking-widest text-[#0052CC]">
              TRANSPARENT SAAS PRICING
            </span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-[#172B4D]">
              Start free, scale as your organization grows
            </h2>
            <p className="mt-3 text-sm text-[#42526E]">
              Choose a plan to register your Organization and start creating workspaces immediately.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-xl border-2 p-8 flex flex-col justify-between transition-all ${
                  plan.highlight
                    ? 'border-[#0052CC] bg-white shadow-2xl shadow-[#0052CC]/10'
                    : 'border-[#DFE1E6] bg-[#FAFBFC]'
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-3.5 left-6 rounded bg-[#0052CC] px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white">
                    {plan.badge}
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-2xl font-black text-[#172B4D]">{plan.name}</h3>
                    <span className="rounded bg-[#EBECF0] px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-[#42526E]">
                      {plan.id}
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-bold text-[#0052CC]">{plan.subtitle}</p>
                  <p className="mt-2 text-xs text-[#5E6C84]">{plan.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1.5">
                    <span className="text-4xl font-black text-[#172B4D]">{plan.price}</span>
                    <span className="text-xs font-semibold text-[#5E6C84]">{plan.period}</span>
                  </div>

                  <Link
                    href={`/register?plan=${plan.id}`}
                    className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-md px-5 py-3 text-sm font-bold transition-all ${
                      plan.highlight
                        ? 'bg-[#0052CC] hover:bg-[#0747A6] text-white shadow-sm'
                        : 'border-2 border-[#0052CC] text-[#0052CC] hover:bg-[#DEEBFF]/50'
                    }`}
                  >
                    {plan.cta}
                    <ArrowRight className="h-4 w-4" />
                  </Link>

                  <ul className="mt-6 space-y-3 border-t border-[#DFE1E6] pt-6">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-[#172B4D]">
                        <Check className="h-4 w-4 text-[#36B37E] shrink-0 mt-0.5 stroke-[2.5]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Atlassian Blue Bottom CTA Banner */}
      <section className="bg-gradient-to-r from-[#0747A6] via-[#0052CC] to-[#0065FF] py-16 px-4 sm:px-6 text-center text-white">
        <div className="mx-auto max-w-3xl">
          <h2 className="text-3xl sm:text-4xl font-black tracking-tight">
            Move fast, stay aligned, and build better — together
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#DEEBFF]">
            Launch your organization in seconds and bring every workspace, project board, and team member onto TeamHub.
          </p>
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/register?plan=FREE"
              className="w-full sm:w-auto rounded-md bg-white hover:bg-[#F4F5F7] px-7 py-3.5 text-sm font-black text-[#0052CC] shadow-lg transition-all"
            >
              Get TeamHub free
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto rounded-md border border-white/40 hover:bg-white/10 px-7 py-3.5 text-sm font-bold text-white transition-all"
            >
              Sign in to existing workspace
            </Link>
          </div>
        </div>
      </section>

      {/* Enterprise Footer */}
      <footer className="bg-[#F4F5F7] border-t border-[#DFE1E6] py-12 px-4 sm:px-6 lg:px-8 text-xs text-[#5E6C84]">
        <div className="mx-auto max-w-7xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 font-bold text-[#172B4D]">
            <ShieldCheck className="h-4 w-4 text-[#0052CC]" />
            TeamHub Software — Multi-Tenant SaaS Project Management Platform
          </div>
          <div className="flex items-center gap-6 font-semibold">
            <a href="#product-tour" className="hover:text-[#0052CC]">Product</a>
            <a href="#solutions" className="hover:text-[#0052CC]">Solutions</a>
            <a href="#pricing" className="hover:text-[#0052CC]">Pricing</a>
            <Link href="/login" className="hover:text-[#0052CC]">Login</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
