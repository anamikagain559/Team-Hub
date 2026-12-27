"use client";
import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import useWorkspaceStore from '../../../store/useWorkspaceStore';
import useAuthStore from '../../../store/useAuthStore';
import Swal from 'sweetalert2';
import {
  ShieldCheck,
  CreditCard,
  Smartphone,
  Lock,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Building2,
  Sparkles,
} from 'lucide-react';

const PLAN_FEATURES = {
  PRO: [
    'Unlimited Workspaces & Project Boards',
    'Unlimited Team Members & Email Invitations',
    'Cloudinary File Attachments (up to 10 MB)',
    'AI Task Description & Priority Generator',
    'Full Team Workload & CSV Analytics Export',
  ],
  ENTERPRISE: [
    'Multiple Organizations under One Account',
    'Dedicated Multi-Tenant Isolation & Audit Trail',
    '3-Tier Role Hierarchy (Owner / Admin / Member)',
    'Priority Enterprise SLA & Everything in Pro',
  ],
};

export default function CheckoutGatewayPage() {
  const params = useParams();
  const sessionId = params?.sessionId;
  const router = useRouter();
  const { accessToken } = useAuthStore();
  const {
    fetchBillingSession,
    confirmBillingPayment,
    cancelBillingPayment,
    fetchOrganizations,
    currentWorkspace,
  } = useWorkspaceStore();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [method, setMethod] = useState('CARD'); // 'CARD' | 'BKASH' | 'NAGAD'

  // Sandbox input fields (pre-filled for effortless testing)
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [cardName, setCardName] = useState('');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvc, setCardCvc] = useState('424');
  const [walletPhone, setWalletPhone] = useState('01700-000000');
  const [walletPin, setWalletPin] = useState('123456');

  useEffect(() => {
    if (!accessToken) {
      router.push(`/login?redirect=${encodeURIComponent(`/checkout/${sessionId}`)}`);
      return;
    }

    const load = async () => {
      setLoading(true);
      try {
        const data = await fetchBillingSession(sessionId);
        setSession(data);
        setCardName(data?.user?.name || 'Organization Owner');
      } catch (err) {
        router.push('/dashboard/organization');
      } finally {
        setLoading(false);
      }
    };
    if (sessionId) load();
  }, [sessionId, accessToken]);

  const handlePayNow = async (e) => {
    e.preventDefault();
    if (!session) return;
    setProcessing(true);
    try {
      const paymentLabel =
        method === 'CARD'
          ? 'VISA_4242'
          : method === 'BKASH'
          ? 'BKASH_SANDBOX'
          : 'NAGAD_SANDBOX';

      const res = await confirmBillingPayment(sessionId, paymentLabel);
      await fetchOrganizations();

      await Swal.fire({
        icon: 'success',
        title: 'Payment Successful!',
        html: `<p style="font-size:14px;color:#475569;"><b>${session.organization?.name}</b> is now upgraded to the <b>${session.plan}</b> Plan.<br/><span style="font-size:12px;color:#64748b;">Transaction ID: ${res?.payment?.transactionId || 'Confirmed'}</span></p>`,
        confirmButtonColor: '#0052CC',
        confirmButtonText: 'Continue to Organization',
      });

      router.push(currentWorkspace ? '/dashboard/organization' : '/workspaces');
    } catch (err) {
      // GlobalErrorHandler displays SweetAlert2 notification
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = async () => {
    try {
      await cancelBillingPayment(sessionId);
    } catch (e) {}
    router.push(currentWorkspace ? '/dashboard/organization' : '/workspaces');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center">
        <Loader2 className="h-9 w-9 animate-spin text-[#0052CC]" />
      </div>
    );
  }

  if (!session) return null;

  const features = PLAN_FEATURES[session.plan] || PLAN_FEATURES.PRO;

  return (
    <div className="min-h-screen bg-[#F4F5F7] text-[#172B4D] py-10 px-4 sm:px-6">
      <div className="mx-auto max-w-5xl">
        {/* Top Bar */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={handleCancel}
            className="inline-flex items-center gap-2 text-sm font-bold text-[#42526E] hover:text-[#172B4D]"
          >
            <ArrowLeft className="h-4 w-4" />
            Cancel &amp; Return
          </button>
          <div className="inline-flex items-center gap-2 rounded-full bg-amber-100 border border-amber-300 px-3.5 py-1 text-xs font-bold text-amber-800">
            <Sparkles className="h-3.5 w-3.5" />
            Sandbox Payment Gateway (Test Mode)
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          {/* Left: Order Summary (2 cols) */}
          <div className="lg:col-span-2 rounded-2xl bg-[#091E42] text-white p-7 flex flex-col justify-between shadow-xl">
            <div className="space-y-6">
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-lg bg-[#0052CC] flex items-center justify-center font-black">
                  T
                </div>
                <div>
                  <div className="text-sm font-black">TeamHub Billing</div>
                  <div className="text-[11px] text-slate-400">Multi-Tenant SaaS Subscription</div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-5">
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#4C9AFF]">
                  Subscribe to {session.plan}
                </span>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-4xl font-black">${session.amount}.00</span>
                  <span className="text-xs text-slate-400">USD / month</span>
                </div>
              </div>

              <div className="rounded-xl bg-white/[0.06] border border-white/10 p-4 space-y-1.5">
                <div className="text-[11px] uppercase tracking-wider text-slate-400 font-bold flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5 text-[#4C9AFF]" />
                  Tenant Organization
                </div>
                <div className="text-base font-bold">{session.organization?.name}</div>
                <div className="text-xs font-mono text-slate-400">/{session.organization?.slug}</div>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Unlocked Immediately
                </div>
                {features.map((f) => (
                  <div key={f} className="flex items-start gap-2 text-xs text-slate-200">
                    <CheckCircle2 className="h-4 w-4 text-[#36B37E] shrink-0 mt-0.5" />
                    <span>{f}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-6 mt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#36B37E]" />
                256-bit Encrypted Checkout
              </span>
              <span>30-Day Cycle</span>
            </div>
          </div>

          {/* Right: Payment Form (3 cols) */}
          <div className="lg:col-span-3 rounded-2xl bg-white border border-[#DFE1E6] p-7 sm:p-8 shadow-lg">
            <h2 className="text-xl font-black text-[#172B4D]">Select Payment Method</h2>
            <p className="text-xs text-[#5E6C84] mt-1">
              Pre-filled with sandbox test credentials — click Pay Now to complete instant upgrade.
            </p>

            {/* Method Selector Tabs */}
            <div className="grid grid-cols-3 gap-2.5 mt-5">
              {[
                { id: 'CARD', label: 'Card', sub: 'Visa / Master', icon: CreditCard },
                { id: 'BKASH', label: 'bKash', sub: 'Mobile Wallet', icon: Smartphone },
                { id: 'NAGAD', label: 'Nagad', sub: 'Mobile Wallet', icon: Smartphone },
              ].map((m) => {
                const active = method === m.id;
                return (
                  <button
                    type="button"
                    key={m.id}
                    onClick={() => setMethod(m.id)}
                    className={`rounded-xl border-2 p-3 text-left transition-all ${
                      active
                        ? 'border-[#0052CC] bg-[#DEEBFF]/40'
                        : 'border-[#DFE1E6] hover:border-slate-300'
                    }`}
                  >
                    <m.icon className={`h-4 w-4 ${active ? 'text-[#0052CC]' : 'text-[#5E6C84]'}`} />
                    <div className="text-xs font-black mt-1.5">{m.label}</div>
                    <div className="text-[10px] text-[#5E6C84]">{m.sub}</div>
                  </button>
                );
              })}
            </div>

            <form onSubmit={handlePayNow} className="mt-6 space-y-4">
              {method === 'CARD' ? (
                <>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#5E6C84]">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      required
                      value={cardName}
                      onChange={(e) => setCardName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#DFE1E6] bg-[#FAFBFC] px-3.5 py-2.5 text-sm font-medium focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold uppercase text-[#5E6C84]">
                      Test Card Number
                    </label>
                    <input
                      type="text"
                      required
                      value={cardNumber}
                      onChange={(e) => setCardNumber(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#DFE1E6] bg-[#FAFBFC] px-3.5 py-2.5 text-sm font-mono font-semibold focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-bold uppercase text-[#5E6C84]">Expiry</label>
                      <input
                        type="text"
                        required
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#DFE1E6] bg-[#FAFBFC] px-3.5 py-2.5 text-sm font-mono focus:border-[#0052CC] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-bold uppercase text-[#5E6C84]">CVC</label>
                      <input
                        type="text"
                        required
                        value={cardCvc}
                        onChange={(e) => setCardCvc(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-[#DFE1E6] bg-[#FAFBFC] px-3.5 py-2.5 text-sm font-mono focus:border-[#0052CC] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#5E6C84]">
                      {method === 'BKASH' ? 'bKash' : 'Nagad'} Sandbox Account Number
                    </label>
                    <input
                      type="text"
                      required
                      value={walletPhone}
                      onChange={(e) => setWalletPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#DFE1E6] bg-[#FAFBFC] px-3.5 py-2.5 text-sm font-mono font-semibold focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-[#5E6C84]">
                      Sandbox OTP / PIN
                    </label>
                    <input
                      type="password"
                      required
                      value={walletPin}
                      onChange={(e) => setWalletPin(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-[#DFE1E6] bg-[#FAFBFC] px-3.5 py-2.5 text-sm font-mono focus:border-[#0052CC] focus:bg-white focus:outline-none"
                    />
                  </div>
                </>
              )}

              <div className="rounded-xl bg-[#F4F5F7] p-3.5 flex items-center justify-between text-xs font-bold">
                <span className="text-[#42526E]">Total Due Today</span>
                <span className="text-base font-black text-[#172B4D]">${session.amount}.00 USD</span>
              </div>

              <button
                type="submit"
                disabled={processing || session.status === 'PAID'}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#0052CC] hover:bg-[#0747A6] py-3.5 text-sm font-black text-white shadow-lg shadow-[#0052CC]/20 transition-all disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing Payment...
                  </>
                ) : session.status === 'PAID' ? (
                  'Already Paid'
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Pay ${session.amount}.00 &amp; Upgrade to {session.plan}
                  </>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
