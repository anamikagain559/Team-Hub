"use client";
import React, { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, Mail, Lock, ArrowRight, ShieldAlert, Building2, User } from 'lucide-react';
import useAuthStore from '../../../store/useAuthStore';

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const DEMO_ACCOUNTS = [
  {
    id: 'superadmin',
    label: 'Super Admin',
    sub: 'Platform Console',
    email: process.env.NEXT_PUBLIC_SUPER_ADMIN_EMAIL || 'admin@teamhub.com',
    password: process.env.NEXT_PUBLIC_SUPER_ADMIN_PASSWORD || 'admin123',
    icon: ShieldAlert,
    accent: 'border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300',
  },
  {
    id: 'admin',
    label: 'Admin',
    sub: 'Org & Workspace',
    email: 'lead@teamhub.com',
    password: 'lead123',
    icon: Building2,
    accent: 'border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300',
  },
  {
    id: 'member',
    label: 'Member',
    sub: 'Team Member',
    email: 'member@teamhub.com',
    password: 'member123',
    icon: User,
    accent: 'border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300',
  },
];

function LoginForm() {
  const { login, isLoading, error } = useAuthStore();
  const [activeDemo, setActiveDemo] = useState(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');
  const upgradePlan = searchParams.get('upgradePlan');

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const performLogin = async (email, password) => {
    try {
      await login(email, password);
      if (redirectUrl) {
        router.push(redirectUrl);
        return;
      }
      if (upgradePlan && ['PRO', 'ENTERPRISE'].includes(upgradePlan)) {
        router.push(`/dashboard/organization?autoCheckout=${encodeURIComponent(upgradePlan)}`);
        return;
      }
      const loggedInUser = useAuthStore.getState().user;
      if (loggedInUser?.role === 'ADMIN') {
        router.push('/admin');
      } else {
        router.push('/workspaces');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setActiveDemo(null);
    }
  };

  const onSubmit = async (data) => {
    await performLogin(data.email, data.password);
  };

  const handleQuickDemoLogin = async (account) => {
    setActiveDemo(account.id);
    setValue('email', account.email, { shouldValidate: true });
    setValue('password', account.password, { shouldValidate: true });
    await performLogin(account.email, account.password);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a] px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full max-w-md space-y-7">
        <div className="text-center">
          <h2 className="mt-4 text-3xl font-bold tracking-tight text-white">
            Welcome back
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Log in to your TeamHub account or try a 1-click role demo
          </p>
        </div>

        {/* 3 Quick Role Demo Login Buttons */}
        <div className="space-y-2.5">
          <div className="text-[11px] font-black uppercase tracking-widest text-gray-500 text-center">
            Quick Demo Login
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            {DEMO_ACCOUNTS.map((acc) => {
              const Icon = acc.icon;
              const busy = isLoading && activeDemo === acc.id;
              return (
                <button
                  key={acc.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleQuickDemoLogin(acc)}
                  className={`flex flex-col items-center justify-center rounded-xl border p-3 text-center transition-all disabled:opacity-50 ${acc.accent}`}
                >
                  {busy ? (
                    <Loader2 className="h-4 w-4 animate-spin mb-1" />
                  ) : (
                    <Icon className="h-4 w-4 mb-1" />
                  )}
                  <span className="text-xs font-black text-white">{acc.label}</span>
                  <span className="text-[10px] opacity-75 mt-0.5">{acc.sub}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-white/10" />
          <span className="mx-3 shrink text-[11px] font-bold uppercase tracking-widest text-gray-500">
            Or sign in with email
          </span>
          <div className="flex-grow border-t border-white/10" />
        </div>

        <form className="space-y-5" onSubmit={handleSubmit(onSubmit)}>
          <div className="space-y-4 rounded-md shadow-sm">
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Mail className="h-5 w-5 text-gray-500" />
              </div>
              <input
                {...register('email')}
                type="email"
                className="block w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-3 text-white placeholder-gray-500 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                placeholder="Email address"
              />
              {errors.email && (
                <p className="mt-1 text-xs text-destructive">{errors.email.message}</p>
              )}
            </div>

            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Lock className="h-5 w-5 text-gray-500" />
              </div>
              <input
                {...register('password')}
                type="password"
                className="block w-full rounded-xl border border-white/10 bg-white/5 py-3 pl-10 pr-3 text-white placeholder-gray-500 focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary sm:text-sm"
                placeholder="Password"
              />
              {errors.password && (
                <p className="mt-1 text-xs text-destructive">{errors.password.message}</p>
              )}
            </div>
          </div>

          {error && (
            <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div>
            <button
              type="submit"
              disabled={isLoading}
              className="group relative flex w-full justify-center rounded-xl bg-primary px-3 py-3 text-sm font-semibold text-white hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 focus:ring-offset-[#0a0a0a] disabled:opacity-50"
            >
              {isLoading && !activeDemo ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>
                  Sign in
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </>
              )}
            </button>
          </div>
        </form>

        <div className="text-center">
          <p className="text-sm text-gray-400">
            Don&apos;t have an account?{' '}
            <Link href="/register" className="font-medium text-primary hover:text-primary/80">
              Register here
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0a0a0a]">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
