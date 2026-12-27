"use client";
import React, { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Mail, Lock, User, Building2, ArrowRight, Sparkles, ArrowLeft } from 'lucide-react';
import axios from 'axios';

import { getApiUrl } from '../../../lib/urlHelper';
const API_URL = getApiUrl();

const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  organizationName: z.string().optional(),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const PLAN_OPTIONS = [
  { id: 'FREE', label: 'Starter (Free)', desc: 'Up to 10 members' },
  { id: 'PRO', label: 'Pro ($29/mo)', desc: 'Unlimited workspaces' },
  { id: 'ENTERPRISE', label: 'Enterprise ($99/mo)', desc: 'Multi-org & SLA' },
];

function RegisterForm() {
  const searchParams = useSearchParams();
  const planParam = searchParams.get('plan');
  const initialPlan = ['FREE', 'PRO', 'ENTERPRISE'].includes(planParam) ? planParam : 'FREE';
  const prefillEmail = searchParams.get('email') || '';
  const redirectUrl = searchParams.get('redirect') || '';

  // Default to 'organization' if ?plan= is passed, otherwise 'user' if invited, else 'user'
  const [accountType, setAccountType] = useState(planParam ? 'organization' : 'user');
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();

  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: { email: prefillEmail },
  });

  const onSubmit = async (data) => {
    setError(null);
    if (accountType === 'organization' && (!data.organizationName || data.organizationName.trim().length < 2)) {
      setError('Organization name must be at least 2 characters.');
      return;
    }

    setIsLoading(true);
    try {
      const payload =
        accountType === 'organization'
          ? {
              name: data.name,
              email: data.email,
              password: data.password,
              organizationName: data.organizationName.trim(),
              plan: selectedPlan,
            }
          : {
              name: data.name,
              email: data.email,
              password: data.password,
            };

      const res = await axios.post(`${API_URL}/auth/register`, payload);
      const pendingPlan = res.data?.data?.pendingUpgradePlan;
      if (redirectUrl) {
        router.push(`/login?redirect=${encodeURIComponent(redirectUrl)}`);
      } else if (pendingPlan) {
        router.push(`/login?upgradePlan=${encodeURIComponent(pendingPlan)}`);
      } else {
        router.push('/login');
      }
    } catch (err) {
      console.error('Registration Error Details:', err);
      setError(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#07070a] px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-6">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 hover:text-white mb-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Home
          </Link>
          <div className="text-center">
            {accountType === 'organization' && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-bold uppercase tracking-widest text-indigo-400 mb-3">
                <Sparkles className="h-3 w-3" />
                Selected Plan: {selectedPlan}
              </span>
            )}
            <h2 className="text-3xl font-black tracking-tight text-white">
              {accountType === 'organization' ? 'Launch your Organization' : 'Create User Account'}
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              {accountType === 'organization'
                ? 'Create your tenant organization & start adding workspaces'
                : 'Join an invited organization or collaborate with your team'}
            </p>
          </div>
        </div>

        {/* Account Type Toggle: User vs Organization */}
        <div className="grid grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
          <button
            type="button"
            onClick={() => {
              setAccountType('user');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
              accountType === 'user'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <User className="h-4 w-4" />
            User
          </button>
          <button
            type="button"
            onClick={() => {
              setAccountType('organization');
              setError(null);
            }}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black uppercase tracking-wider transition-all ${
              accountType === 'organization'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Building2 className="h-4 w-4" />
            Organization
          </button>
        </div>

        {/* Plan Selector (only when Organization is selected) */}
        {accountType === 'organization' && (
          <div className="grid grid-cols-3 gap-2">
            {PLAN_OPTIONS.map((p) => (
              <button
                type="button"
                key={p.id}
                onClick={() => setSelectedPlan(p.id)}
                className={`rounded-2xl border p-3 text-left transition-all ${
                  selectedPlan === p.id
                    ? 'border-indigo-500 bg-indigo-500/15 text-white'
                    : 'border-white/10 bg-white/[0.02] text-slate-400 hover:border-white/20'
                }`}
              >
                <div className="text-xs font-black">{p.id}</div>
                <div className="text-[10px] opacity-75 mt-0.5">{p.desc}</div>
              </button>
            ))}
          </div>
        )}

        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4">
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <User className="h-5 w-5 text-gray-500" />
              </div>
              <input
                {...register('name')}
                type="text"
                className="block w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-3 text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                placeholder="Full Name"
              />
              {errors.name && (
                <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>
              )}
            </div>

            {accountType === 'organization' && (
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                  <Building2 className="h-5 w-5 text-indigo-400" />
                </div>
                <input
                  {...register('organizationName')}
                  type="text"
                  className="block w-full rounded-xl border border-indigo-500/30 bg-white/5 py-3 pl-10 pr-3 text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                  placeholder="Organization / Company Name (e.g. Acme Corp)"
                />
                <p className="mt-1 text-[11px] text-gray-500">
                  Creates your Organization on the <strong className="text-indigo-400">{selectedPlan}</strong> plan.
                </p>
              </div>
            )}

            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Mail className="h-5 w-5 text-gray-500" />
              </div>
              <input
                {...register('email')}
                type="email"
                className="block w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-3 text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                placeholder="Email Address"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>
              )}
            </div>

            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-gray-500" />
              </div>
              <input
                {...register('password')}
                type="password"
                className="block w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-3 text-white placeholder-gray-500 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                placeholder="Password (min 6 characters)"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-red-400">{errors.password.message}</p>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-sm text-red-400">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="group relative flex w-full justify-center rounded-xl bg-indigo-600 px-3 py-3 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-50 transition-all"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <>
                {accountType === 'organization'
                  ? `Create Organization (${selectedPlan} Plan)`
                  : 'Register User'}
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>
        </form>

        <div className="text-center">
          <p className="text-sm text-gray-400">
            Already have an account?{' '}
            <Link href="/login" className="font-semibold text-indigo-400 hover:text-indigo-300">
              Log in here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#07070a]">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
