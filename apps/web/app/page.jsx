"use client";
import React from 'react';
import Link from 'next/link';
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
  Bot,
  Lock,
  CheckCircle2,
  Users,
  Target,
  Bell,
  TrendingUp,
  HelpCircle,
  Rocket,
  ChevronDown,
} from 'lucide-react';

const FEATURES = [
  {
    title: 'Organization Management',
    desc: 'Launch isolated multi-tenant organizations with dedicated slugs, roles, and subscription tiers.',
    icon: Building2,
  },
  {
    title: 'Unlimited Workspaces',
    desc: 'Spin up separate workspaces for Engineering, Design, Marketing, or client teams under one roof.',
    icon: Layers,
  },
  {
    title: 'Kanban Project Boards',
    desc: 'Organize work across To Do, In Progress, In Review, and Done with clear deadlines and owners.',
    icon: Kanban,
  },
  {
    title: 'Comments & File Attachments',
    desc: 'Collaborate with task comments and Cloudinary file uploads attached to the work itself.',
    icon: Paperclip,
  },
  {
    title: 'Goals & Milestones',
    desc: 'Connect daily tasks to bigger outcomes with measurable milestones and due dates.',
    icon: Target,
  },
  {
    title: 'Real-Time Activity & Analytics',
    desc: 'Track completion rates, overdue work, weekly velocity, and a complete audit trail.',
    icon: BarChart3,
  },
];

const PLANS = [
  {
    id: 'FREE',
    name: 'Starter',
    price: '$0',
    period: '/month',
    tagline: 'For small teams getting started with structured workflows.',
    highlight: false,
    cta: 'Start Free Organization',
    features: [
      '1 Organization (Tenant)',
      'Up to 10 Team Members',
      'Multiple Workspaces & Kanban Boards',
      'Task Assignment, Deadlines & Comments',
      'AI Workspace Insights',
      'Basic Team Analytics & Activity Logs',
    ],
  },
  {
    id: 'PRO',
    name: 'Pro',
    price: '$29',
    period: '/month',
    tagline: 'For growing businesses managing multiple departments & projects.',
    highlight: true,
    badge: 'Most Popular',
    cta: 'Choose Pro Plan',
    features: [
      'Unlimited Workspaces & Project Boards',
      'Unlimited Team Members',
      'Cloudinary File Attachments (up to 10MB)',
      'Full Team Workload & CSV Analytics Export',
      'AI Copilot with Workspace Insights',
      'Granular Org & Workspace RBAC',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    price: '$99',
    period: '/month',
    tagline: 'For multi-org enterprises needing strict isolation & governance.',
    highlight: false,
    cta: 'Choose Enterprise',
    features: [
      'Multiple Organizations under One Account',
      'Dedicated Tenant Isolation & Audit Logs',
      'Advanced Role Hierarchy (Owner/Admin/Member)',
      'Priority Support & Custom SLA',
      'Everything in Pro included',
    ],
  },
];

const FAQS = [
  {
    q: 'What is TeamHub?',
    a: 'TeamHub is a multi-tenant project management platform that combines organizations, workspaces, Kanban boards, goals, announcements, analytics, and an AI copilot in one place.',
  },
  {
    q: 'How does multi-tenant isolation work?',
    a: 'Every organization has its own workspaces and members. Workspace roles and membership checks are enforced on both API routes and service calls, so members only see and modify data inside workspaces they belong to.',
  },
  {
    q: 'What does the AI Copilot do?',
    a: 'The AI Copilot reads the current workspace’s tasks, goals, and recent activity and generates an executive summary, delivery risks, and recommended next actions. Access is limited to members of that workspace.',
  },
  {
    q: 'Does TeamHub support roles and permissions?',
    a: 'Yes. Organizations support Owner, Admin, and Member roles, while workspaces support Admin and Member roles. The platform also protects the last owner and last workspace admin from accidental removal.',
  },
  {
    q: 'Can I use TeamHub for free?',
    a: 'Yes. The Starter plan lets you create an organization, multiple workspaces, and collaborate with a small team at no cost.',
  },
  {
    q: 'How do I get started?',
    a: 'Choose a plan, register your organization, create a workspace, and invite your team. You can also explore the live demo from the login page.',
  },
];

export default function LandingPage() {
  const { accessToken, user } = useAuthStore();

  return (
    <div className="min-h-screen bg-[#07070a] text-white selection:bg-indigo-500/30">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07070a]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-black text-white shadow-lg shadow-indigo-500/30">
              T
            </div>
            <div>
              <span className="text-base font-black tracking-tight">TeamHub</span>
              <span className="ml-2 rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-black uppercase tracking-widest text-indigo-400">
                SaaS
              </span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-semibold text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#ai" className="hover:text-white transition-colors">AI Copilot</a>
            <a href="#security" className="hover:text-white transition-colors">Security</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
          </nav>

          <div className="flex items-center gap-3">
            {accessToken ? (
              <Link
                href={user?.role === 'ADMIN' ? '/admin' : '/workspaces'}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-bold text-white transition-all"
              >
                {user?.role === 'ADMIN' ? 'Super Admin Console' : 'Go to Workspaces'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="hidden sm:inline-flex rounded-xl px-4 py-2 text-sm font-bold text-slate-300 hover:text-white transition-colors"
                >
                  Log in
                </Link>
                <a
                  href="#pricing"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-4 py-2 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition-all"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </a>
              </>
            )}
          </div>
        </div>
      </header>

      {/* 1. Hero */}
      <section className="relative overflow-hidden px-6 pt-20 pb-20">
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[480px] w-[820px] rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="pointer-events-none absolute -left-24 top-40 h-64 w-64 rounded-full bg-sky-500/10 blur-3xl" />
        <div className="relative mx-auto max-w-5xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-bold text-indigo-300 mb-6">
            <Sparkles className="h-3.5 w-3.5" />
            Multi-Tenant SaaS Project Management with AI Copilot
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-black tracking-tight leading-[1.05]">
            Unify Multiple Teams, Projects & Workflows in{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
              One SaaS Platform
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-slate-400 leading-relaxed">
            Stop juggling disconnected tools. Pick a plan for your organization, create dedicated workspaces for every department, and run projects with Kanban boards, goals, comments, file attachments, activity logs, analytics, and AI-powered workspace insights.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#pricing"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 px-7 py-3.5 text-sm font-black text-white shadow-xl shadow-indigo-600/25 transition-all"
            >
              Start Your Organization
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 px-7 py-3.5 text-sm font-bold text-white transition-all"
            >
              Try Live Demo Login
            </Link>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-xs font-semibold text-slate-400">
            {['Multi-tenant organizations', 'Role-based access control', 'AI Workspace Copilot', 'Real-time notifications'].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Product Preview */}
      <section id="product" className="relative px-6 pb-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Product Preview</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              Your entire delivery command center
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400">
              One workspace view for project boards, task progress, team workload, and AI guidance.
            </p>
          </div>

          <div className="relative rounded-[2rem] border border-white/10 bg-gradient-to-b from-white/[0.06] to-white/[0.01] p-2 sm:p-3 shadow-2xl shadow-indigo-950/40">
            <div className="overflow-hidden rounded-[1.5rem] border border-white/[0.06] bg-[#0a0a10]">
              {/* Browser chrome */}
              <div className="flex items-center gap-2 border-b border-white/5 px-4 py-3">
                <span className="h-2.5 w-2.5 rounded-full bg-red-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                <div className="ml-3 flex-1 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-1 text-[10px] font-medium text-slate-500">
                  app.teamhub.dev/workspaces/product
                </div>
              </div>

              <div className="flex min-h-[430px]">
                {/* Mock sidebar */}
                <aside className="hidden w-48 shrink-0 border-r border-white/5 bg-white/[0.015] p-4 md:block">
                  <div className="flex items-center gap-2 rounded-xl border border-white/5 bg-white/[0.03] p-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-black">P</div>
                    <div>
                      <div className="text-[11px] font-black">Product Team</div>
                      <div className="text-[9px] font-bold uppercase tracking-widest text-indigo-400">Acme Inc.</div>
                    </div>
                  </div>
                  <div className="mt-5 space-y-1">
                    {[
                      { icon: BarChart3, label: 'Dashboard', active: true },
                      { icon: Kanban, label: 'Project Boards' },
                      { icon: CheckCircle2, label: 'Action Items' },
                      { icon: Target, label: 'Goals' },
                      { icon: MessageSquare, label: 'Announcements' },
                      { icon: Users, label: 'Team' },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className={`flex items-center gap-2 rounded-lg px-2.5 py-2 text-[11px] font-semibold ${
                          item.active ? 'bg-indigo-500/15 text-indigo-300' : 'text-slate-500'
                        }`}
                      >
                        <item.icon className="h-3.5 w-3.5" />
                        {item.label}
                      </div>
                    ))}
                  </div>
                </aside>

                {/* Mock main */}
                <div className="min-w-0 flex-1 p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-black">Delivery overview</div>
                      <div className="text-[10px] text-slate-500">Product Team · Live workspace</div>
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Live
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2.5">
                    {[
                      { label: 'Completion', value: '72%' },
                      { label: 'Projects', value: '4' },
                      { label: 'Overdue', value: '2' },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-xl border border-white/5 bg-white/[0.03] p-3">
                        <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{stat.label}</div>
                        <div className="mt-1 text-lg font-black">{stat.value}</div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_190px]">
                    {/* Mock board */}
                    <div className="rounded-xl border border-white/5 bg-white/[0.02] p-3">
                      <div className="mb-3 flex items-center justify-between">
                        <div className="text-[11px] font-black">Website Launch Board</div>
                        <span className="rounded-md bg-indigo-500/15 px-1.5 py-0.5 text-[9px] font-bold text-indigo-300">Kanban</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { title: 'To Do', color: 'bg-slate-400', cards: ['Design pricing page', 'Write release notes'] },
                          { title: 'In Progress', color: 'bg-blue-400', cards: ['Build auth flow', 'API integration'] },
                          { title: 'Done', color: 'bg-emerald-400', cards: ['Set up CI', 'Seed demo data'] },
                        ].map((col) => (
                          <div key={col.title} className="rounded-lg bg-white/[0.025] p-2">
                            <div className="mb-2 flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-slate-400">
                              <span className={`h-1.5 w-1.5 rounded-full ${col.color}`} />
                              {col.title}
                            </div>
                            <div className="space-y-1.5">
                              {col.cards.map((card) => (
                                <div key={card} className="rounded-lg border border-white/5 bg-[#11111a] p-2 text-[9px] font-semibold leading-snug text-slate-300">
                                  {card}
                                  <div className="mt-1.5 flex items-center justify-between text-[8px] text-slate-500">
                                    <span>Acme</span>
                                    <span className="h-3.5 w-3.5 rounded-full bg-indigo-500/30" />
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Mock AI panel */}
                    <div className="rounded-xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 to-sky-500/5 p-3">
                      <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-indigo-300">
                        <Sparkles className="h-3 w-3" />
                        AI Copilot
                      </div>
                      <div className="mt-2 text-[11px] font-black leading-snug">
                        Delivery is healthy, with two items at risk
                      </div>
                      <p className="mt-1.5 text-[9px] leading-relaxed text-slate-400">
                        Two high-priority tasks are overdue in the current workspace.
                      </p>
                      <div className="mt-3 space-y-1.5">
                        {['Review overdue priorities', 'Rebalance in-progress work'].map((tip) => (
                          <div key={tip} className="flex items-start gap-1.5 rounded-lg border border-white/5 bg-black/20 p-1.5 text-[8.5px] text-slate-300">
                            <CheckCircle2 className="mt-0.5 h-2.5 w-2.5 shrink-0 text-emerald-400" />
                            {tip}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. How It Works */}
      <section id="how-it-works" className="border-y border-white/5 bg-white/[0.015] px-6 py-20">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-400">How It Works</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              From signup to shipping in three steps
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Select a Plan & Register Org',
                desc: 'Pick Free, Pro, or Enterprise and register your company to get an isolated tenant organization instantly.',
              },
              {
                step: '02',
                title: 'Create Workspaces & Invite Team',
                desc: 'Spin up separate workspaces for Engineering, Marketing, Design, or Clients and invite your team with clear roles.',
              },
              {
                step: '03',
                title: 'Run Projects & Use AI Insights',
                desc: 'Manage Kanban boards, goals, and deadlines, then let the AI Copilot surface risks and next actions.',
              },
            ].map((item) => (
              <div key={item.step} className="rounded-3xl border border-white/10 bg-[#0c0c10] p-6">
                <span className="text-xs font-black tracking-widest text-indigo-400">STEP {item.step}</span>
                <h3 className="mt-2 text-lg font-black">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Platform Capabilities</span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
            Everything modern businesses need to execute
          </h2>
          <p className="mt-3 text-sm sm:text-base text-slate-400">
            Agile delivery, team communication, and operational visibility in one connected system.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-3xl border border-white/10 bg-white/[0.02] p-6 hover:border-indigo-500/40 transition-all"
            >
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-500/15 text-indigo-400">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="text-lg font-bold text-white">{f.title}</h3>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. AI Copilot */}
      <section id="ai" className="relative overflow-hidden border-y border-white/5 bg-[#090912] px-6 py-24">
        <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-[700px] -translate-x-1/2 rounded-full bg-indigo-600/15 blur-[110px]" />
        <div className="relative mx-auto max-w-6xl grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-indigo-300">
              <Bot className="h-3.5 w-3.5" />
              AI Copilot
            </div>
            <h2 className="mt-4 text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Meet your AI workspace copilot
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-400">
              Generate an instant read on delivery health from real workspace data. The AI Copilot analyzes tasks, goals, and deadlines to help teams decide what to do next.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                'Executive summary of current delivery health',
                'Overdue-task and priority risk detection',
                'Recommended next actions grounded in workspace data',
                'Workspace-scoped access enforced by role-based permissions',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-slate-300">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 px-5 py-2.5 text-sm font-bold text-white transition-all"
              >
                Try it in the dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#pricing"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition-all"
              >
                View plans
              </a>
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-r from-indigo-500/20 via-sky-500/10 to-emerald-500/10 blur-2xl" />
            <div className="relative rounded-3xl border border-white/10 bg-[#0d0d14]/90 p-6 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300">
                    <Sparkles className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-[10px] font-black uppercase tracking-[0.16em] text-indigo-400">AI Workspace Insights</div>
                    <div className="text-xs font-bold text-slate-300">Product Team</div>
                  </div>
                </div>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[9px] font-bold uppercase tracking-widest text-slate-400">
                  Live
                </span>
              </div>

              <div className="mt-5 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                <h3 className="text-sm font-black text-white">Delivery is moving, but two items need attention</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">
                  The team has completed most planned work, while two high-priority tasks are past their due date and one goal is approaching its deadline.
                </p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] p-3">
                    <div className="text-[9px] font-black uppercase tracking-widest text-amber-400">Risks</div>
                    <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-slate-300">
                      <li>• Two overdue high-priority tasks</li>
                      <li>• One milestone behind schedule</li>
                    </ul>
                  </div>
                  <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-3">
                    <div className="text-[9px] font-black uppercase tracking-widest text-emerald-400">Next actions</div>
                    <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-slate-300">
                      <li>• Reassign the blocked login task</li>
                      <li>• Review goal scope this week</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. Collaboration */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="order-2 lg:order-1 rounded-3xl border border-white/10 bg-[#0c0c12] p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-400">
                <Bell className="h-4 w-4 text-indigo-400" />
                Team updates
              </div>
              <span className="rounded-full bg-indigo-500/15 px-2 py-1 text-[9px] font-bold text-indigo-300">Real-time</span>
            </div>
            <div className="mt-5 space-y-3">
              {[
                { title: 'Announcement · Sprint review moved to Friday', meta: 'Product Team · 2m ago' },
                { title: 'Comment on “Build auth flow”', meta: 'Ada mentioned you · 8m ago' },
                { title: 'Goal milestone updated · Launch v2', meta: 'Progress 75% · 15m ago' },
                { title: 'Project update · Website Launch Board', meta: 'Status moved to In Review · 34m ago' },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-white/5 bg-white/[0.025] p-4">
                  <div className="text-xs font-bold text-slate-200">{item.title}</div>
                  <div className="mt-1 text-[10px] text-slate-500">{item.meta}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Built for collaboration</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              Keep decisions, context, and work in one place
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-400">
              No more losing context across chat threads and spreadsheets. TeamHub connects tasks, goals, comments, announcements, and activity logs inside each workspace.
            </p>
            <div className="mt-7 space-y-4">
              {[
                { icon: MessageSquare, title: 'Announcements & comments', desc: 'Share updates, gather feedback, and keep every conversation attached to the work.' },
                { icon: Activity, title: 'Audit-ready activity logs', desc: 'See who changed what and when across projects, tasks, goals, and comments.' },
                { icon: Bell, title: 'Notifications that matter', desc: 'Stay aware of assignments, mentions, and key updates without checking every page.' },
              ].map((item) => (
                <div key={item.title} className="flex gap-3">
                  <div className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{item.title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Security & Multi-tenancy */}
      <section id="security" className="border-y border-white/5 bg-white/[0.015] px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="max-w-2xl mx-auto text-center mb-12">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Security & Isolation</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              Multi-tenant by design, not by accident
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400">
              Every organization, workspace, and resource is guarded by role-based access checks on the server.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: Building2,
                title: 'Tenant isolation',
                desc: 'Organizations and workspaces keep members, projects, and data separated across every query.',
              },
              {
                icon: ShieldCheck,
                title: 'Role-based access',
                desc: 'Owner, Admin, and Member permissions control sensitive actions at the org and workspace level.',
              },
              {
                icon: Lock,
                title: 'Secure authentication',
                desc: 'JWT access tokens, refresh cookies, and email-verified invitations protect account access.',
              },
              {
                icon: Users,
                title: 'Safe team ownership',
                desc: 'Last-owner and last-admin protections prevent teams from accidentally locking themselves out.',
              },
            ].map((item) => (
              <div key={item.title} className="rounded-3xl border border-white/10 bg-[#0c0c10] p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/10 text-emerald-400">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-black">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Analytics */}
      <section id="analytics" className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div>
            <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Analytics & Reporting</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              Know where delivery stands at a glance
            </h2>
            <p className="mt-4 text-sm sm:text-base leading-relaxed text-slate-400">
              Team analytics turn workspace activity into clear signals. Spot bottlenecks early, balance workload, and walk into standups with real numbers.
            </p>
            <div className="mt-7 grid gap-4 sm:grid-cols-2">
              {[
                { icon: TrendingUp, title: 'Completion rates', desc: 'Track progress over time across tasks and goals.' },
                { icon: Activity, title: 'Overdue signals', desc: 'Surface deadlines that need immediate attention.' },
                { icon: Users, title: 'Team workload', desc: 'See assigned, completed, and in-progress work by member.' },
                { icon: BarChart3, title: 'Exportable reports', desc: 'Admins can export workspace data as CSV for reporting.' },
              ].map((item) => (
                <div key={item.title} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                  <item.icon className="h-4 w-4 text-indigo-400" />
                  <div className="mt-2.5 text-sm font-bold">{item.title}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-[#0c0c12] p-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-xs font-black uppercase tracking-widest text-slate-400">Weekly Delivery Trend</div>
                <div className="mt-1 text-2xl font-black">+38%</div>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-1 text-[10px] font-bold text-emerald-400">On track</span>
            </div>
            <div className="mt-8 flex h-44 items-end gap-4">
              {[38, 52, 45, 68, 74, 88].map((height, index) => (
                <div key={index} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-36 w-full items-end">
                    <div
                      className={`w-full rounded-t-xl ${index === 5 ? 'bg-indigo-500' : 'bg-indigo-500/30'}`}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="text-[9px] font-bold text-slate-500">W{index + 1}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-3 gap-3 border-t border-white/5 pt-4">
              {[
                { label: 'Tasks completed', value: '128' },
                { label: 'Goals reached', value: '18' },
                { label: 'Avg. cycle', value: '2.4d' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="text-lg font-black">{stat.value}</div>
                  <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 9. Use Cases */}
      <section id="use-cases" className="border-y border-white/5 bg-white/[0.015] px-6 py-24">
        <div className="mx-auto max-w-6xl">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Use Cases</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              Built for every team that ships together
            </h2>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Kanban, title: 'Engineering', desc: 'Plan sprints, assign tasks, and track delivery velocity across product teams.' },
              { icon: Target, title: 'Product & Design', desc: 'Connect goals and milestones to day-to-day tasks and design handoffs.' },
              { icon: MessagesIcon, title: 'Marketing & Ops', desc: 'Coordinate campaigns, announcements, and cross-team dependencies in workspaces.' },
              { icon: Building2, title: 'Agencies', desc: 'Create isolated workspaces for each client and manage access with clear roles.' },
            ].map((item) => (
              <div key={item.title} className="rounded-3xl border border-white/10 bg-[#0c0c10] p-6">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-400">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-black">{item.title}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 10. Pricing */}
      <section id="pricing" className="px-6 py-24">
        <div className="mx-auto max-w-7xl">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Simple SaaS Pricing</span>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              Pick a plan for your Organization
            </h2>
            <p className="mt-3 text-sm text-slate-400">
              Select a plan below to create your Organization and immediately start building workspaces.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-7">
            {PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`relative rounded-3xl border p-8 flex flex-col justify-between transition-all ${
                  plan.highlight
                    ? 'border-indigo-500 bg-gradient-to-b from-indigo-500/15 to-[#0c0c12] shadow-2xl shadow-indigo-500/15'
                    : 'border-white/10 bg-[#0c0c10]'
                }`}
              >
                {plan.badge && (
                  <span className="absolute -top-3 right-6 rounded-full bg-indigo-600 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-white">
                    {plan.badge}
                  </span>
                )}

                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-xl font-black">{plan.name}</h3>
                    <span className="rounded-lg bg-white/5 px-2.5 py-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {plan.id}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-400">{plan.tagline}</p>

                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-4xl font-black">{plan.price}</span>
                    <span className="text-sm text-slate-400">{plan.period}</span>
                  </div>

                  <ul className="mt-6 space-y-3 border-t border-white/10 pt-6">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm text-slate-300">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={`/register?plan=${plan.id}`}
                  className={`mt-8 inline-flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-black transition-all ${
                    plan.highlight
                      ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30'
                      : 'bg-white/10 hover:bg-white/15 text-white'
                  }`}
                >
                  {plan.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 11. FAQ */}
      <section id="faq" className="border-t border-white/5 bg-white/[0.015] px-6 py-24">
        <div className="mx-auto max-w-3xl">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-2 text-xs font-black uppercase tracking-widest text-indigo-400">
              <HelpCircle className="h-4 w-4" />
              FAQ
            </div>
            <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
              Questions, answered
            </h2>
          </div>

          <div className="space-y-4">
            {FAQS.map((item) => (
              <details
                key={item.q}
                className="group rounded-2xl border border-white/10 bg-[#0c0c10] p-5 open:border-indigo-500/30"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-white [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-400">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* 12. Final CTA */}
      <section id="get-started" className="px-6 py-24">
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[2.5rem] border border-indigo-500/25 bg-gradient-to-br from-indigo-600/25 via-[#0c0c16] to-sky-600/20 px-6 py-16 sm:px-12 text-center shadow-2xl shadow-indigo-950/30">
          <div className="pointer-events-none absolute -left-16 -top-16 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-sky-500/15 blur-3xl" />
          <div className="relative">
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300">
              <Rocket className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-3xl sm:text-5xl font-black tracking-tight">
              Ready to bring your teams into one workspace?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm sm:text-base text-slate-300">
              Create your organization, launch your first workspace, and let the AI Copilot help your team focus on what matters next.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/register?plan=FREE"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 px-7 py-3.5 text-sm font-black text-white shadow-xl shadow-indigo-600/25 transition-all"
              >
                Create a free organization
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 px-7 py-3.5 text-sm font-bold text-white transition-all"
              >
                Try the live demo
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-10 px-6 text-center text-xs text-slate-500">
        <div className="flex items-center justify-center gap-2 mb-2 text-slate-400 font-bold">
          <ShieldCheck className="h-4 w-4 text-indigo-400" />
          TeamHub — Multi-Tenant SaaS Project Management Platform
        </div>
        <p>Built with Next.js, TypeScript, Express, Prisma, PostgreSQL & Socket.io</p>
      </footer>
    </div>
  );
}

// Small wrapper so the icon usage in the use-case cards stays readable.
function MessagesIcon(props) {
  return <MessageSquare {...props} />;
}
