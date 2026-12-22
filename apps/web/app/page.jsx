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
    desc: 'Drag-and-drop tasks across To Do, In Progress, In Review, and Done with clear deadlines.',
    icon: Kanban,
  },
  {
    title: 'Comments & File Attachments',
    desc: 'Collaborate in real time with threaded task comments and Cloudinary file uploads.',
    icon: Paperclip,
  },
  {
    title: 'Real-Time Activity Logs',
    desc: 'Full audit trail of every project update, status transition, comment, and attachment.',
    icon: Activity,
  },
  {
    title: 'Team Productivity Analytics',
    desc: 'Track completion rates, overdue deadlines, weekly velocity, and per-member workload.',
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
      'Real-Time Socket Notifications & Mentions',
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

          <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing & Plans</a>
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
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
                  className="rounded-xl px-4 py-2 text-sm font-bold text-slate-300 hover:text-white transition-colors"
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

      {/* Hero Section */}
      <section className="relative overflow-hidden px-6 pt-20 pb-24">
        <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 h-[420px] w-[720px] rounded-full bg-indigo-600/20 blur-[120px]" />
        <div className="relative mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-bold text-indigo-300 mb-6">
            <Sparkles className="h-3.5 w-3.5" />
            Multi-Tenant SaaS Project Management Platform
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.08]">
            Unify Multiple Teams, Projects & Workflows in{' '}
            <span className="bg-gradient-to-r from-indigo-400 via-sky-400 to-emerald-400 bg-clip-text text-transparent">
              One SaaS Platform
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-slate-400 leading-relaxed">
            Stop juggling disconnected tools. Pick a plan for your organization, create dedicated workspaces for every department, and ship faster with Kanban boards, task comments, file attachments, activity logs, and team analytics.
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <a
              href="#pricing"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 px-7 py-3.5 text-sm font-black text-white shadow-xl shadow-indigo-600/25 transition-all"
            >
              Choose Your Organization Plan
              <ArrowRight className="h-4 w-4" />
            </a>
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 px-7 py-3.5 text-sm font-bold text-white transition-all"
            >
              Try Live Demo Login
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="border-y border-white/5 bg-white/[0.015] px-6 py-16">
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center">
            {[
              {
                step: '01',
                title: 'Select a Plan & Register Org',
                desc: 'Pick Free, Pro, or Enterprise and register your company to get an isolated tenant organization instantly.',
              },
              {
                step: '02',
                title: 'Create Unlimited Workspaces',
                desc: 'Spin up separate workspaces for Engineering, Marketing, Design, or Clients and invite your team.',
              },
              {
                step: '03',
                title: 'Manage Projects & Analytics',
                desc: 'Run Kanban project boards, track deadlines, discuss in comments, attach files, and monitor workload.',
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

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-7xl px-6 py-24">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-black uppercase tracking-widest text-indigo-400">Platform Capabilities</span>
          <h2 className="mt-2 text-3xl sm:text-4xl font-black tracking-tight">
            Everything modern businesses need to execute
          </h2>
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

      {/* Pricing Section */}
      <section id="pricing" className="border-t border-white/10 bg-white/[0.015] px-6 py-24">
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
