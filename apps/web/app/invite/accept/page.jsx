"use client";
import React, { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import axios from 'axios';
import useAuthStore from '../../../store/useAuthStore';
import { getApiUrl } from '../../../lib/urlHelper';
import Swal from 'sweetalert2';
import {
  MailCheck,
  Loader2,
  Building2,
  Layers,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

const API_URL = getApiUrl();

function AcceptInviteContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const router = useRouter();
  const { accessToken, user, fetchMe } = useAuthStore();

  const [invite, setInvite] = useState(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (accessToken) {
      fetchMe();
    }
  }, [accessToken]);

  useEffect(() => {
    const loadInvite = async () => {
      if (!token) {
        setError('Missing invitation token.');
        setLoading(false);
        return;
      }
      try {
        const res = await axios.get(`${API_URL}/invitations/${token}`, {
          silentError: true,
        });
        setInvite(res.data.data);
      } catch (err) {
        setError(err.response?.data?.message || 'Invalid or expired invitation link.');
      } finally {
        setLoading(false);
      }
    };
    loadInvite();
  }, [token]);

  const handleAccept = async () => {
    if (!accessToken) {
      router.push(`/login?redirect=${encodeURIComponent(`/invite/accept?token=${token}`)}`);
      return;
    }

    setAccepting(true);
    try {
      await axios.post(
        `${API_URL}/invitations/accept`,
        { token },
        { headers: { Authorization: accessToken } }
      );
      await Swal.fire({
        icon: 'success',
        title: 'Invitation Accepted!',
        text: `You have joined ${invite?.workspace?.name || invite?.organization?.name || 'the team'}.`,
        timer: 1800,
        showConfirmButton: false,
      });
      router.push('/workspaces');
    } catch (err) {
      // GlobalErrorHandler already displays alert
    } finally {
      setAccepting(false);
    }
  };

  const targetName = invite?.workspace?.name || invite?.organization?.name || 'TeamHub';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#07070a] px-4 py-12 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0d0d12] p-8 shadow-2xl">
        {loading ? (
          <div className="flex flex-col items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
            <p className="mt-4 text-sm text-slate-400">Verifying your invitation...</p>
          </div>
        ) : error ? (
          <div className="text-center py-6 space-y-4">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto" />
            <h2 className="text-xl font-black">Invitation Unavailable</h2>
            <p className="text-sm text-slate-400">{error}</p>
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white"
            >
              Go to Login
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="text-center">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400 mb-4">
                <MailCheck className="h-7 w-7" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">
                TeamHub Invitation
              </span>
              <h1 className="mt-2 text-2xl font-black">Join {targetName}</h1>
              <p className="mt-2 text-sm text-slate-400">
                <strong className="text-white">{invite?.inviter?.name || 'An Admin'}</strong> invited{' '}
                <span className="text-indigo-300">{invite?.email}</span> as{' '}
                <span className="font-bold text-white">{invite?.role}</span>.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-2 text-xs">
              {invite?.organization && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Building2 className="h-4 w-4 text-indigo-400" />
                  Organization: <strong className="text-white">{invite.organization.name}</strong>
                </div>
              )}
              {invite?.workspace && (
                <div className="flex items-center gap-2 text-slate-300">
                  <Layers className="h-4 w-4 text-emerald-400" />
                  Workspace: <strong className="text-white">{invite.workspace.name}</strong>
                </div>
              )}
            </div>

            {accessToken ? (
              <div className="space-y-3">
                <p className="text-center text-xs text-slate-400">
                  Signed in as <strong className="text-white">{user?.email || 'your account'}</strong>
                </p>
                <button
                  onClick={handleAccept}
                  disabled={accepting}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-black text-white transition-all disabled:opacity-50"
                >
                  {accepting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" />
                      Accept &amp; Join Now
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <Link
                  href={`/register?email=${encodeURIComponent(invite?.email || '')}&redirect=${encodeURIComponent(`/invite/accept?token=${token}`)}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 py-3 text-sm font-black text-white transition-all"
                >
                  Create Account &amp; Join
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={`/login?redirect=${encodeURIComponent(`/invite/accept?token=${token}`)}`}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 py-3 text-sm font-bold text-white transition-all"
                >
                  Already have an account? Log in
                </Link>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#07070a]">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
