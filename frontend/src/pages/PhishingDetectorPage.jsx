import { useState } from 'react';
import { ShieldAlert, ShieldOff } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { ScanReportView } from '../components/ScanReportView';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

export function PhishingDetectorPage() {
  const [domainOrUrl, setDomainOrUrl] = useState('');
  const [claimedBrand, setClaimedBrand] = useState('');
  const [pageTitle, setPageTitle] = useState('');
  const [suspiciousFormAction, setSuspiciousFormAction] = useState('');
  const [asksForCredentials, setAsksForCredentials] = useState(false);
  const [asksForOtpOrPayment, setAsksForOtpOrPayment] = useState(false);
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadSample = () => {
    setDomainOrUrl('http://secure-login-apple-verify.xyz/signin');
    setClaimedBrand('Apple');
    setPageTitle('Urgent Login - Account Suspended');
    setSuspiciousFormAction('https://harvest-collector.top/submit.php');
    setAsksForCredentials(true);
    setAsksForOtpOrPayment(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.detectPhishing({
        domain_or_url: domainOrUrl.trim(),
        claimed_brand: claimedBrand.trim() || null,
        page_title: pageTitle.trim() || null,
        suspicious_form_action: suspiciousFormAction.trim() || null,
        asks_for_credentials: asksForCredentials,
        asks_for_otp_or_payment: asksForOtpOrPayment,
      });
      setReport(res);
    } catch (err) {
      setError(err.message || 'Phishing check failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceLayout title="Phishing Website Detection" eyebrow="FAKE LOGIN & SPOOFING GUARD // MODULE C">
      <div className="space-y-6">
        <TiltCard3D maxTilt={2.5} className="glass-panel cyber-hud-corners rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
              <h2 className="font-display font-bold text-lg text-white">
                Analyze Domain &amp; Fake Login Page Indicators
              </h2>
            </div>
            <button
              type="button"
              onClick={loadSample}
              className="px-3 py-1.5 rounded-lg bg-slate-900 border border-rose-500/35 text-[11px] font-mono-cyber text-rose-300 hover:border-rose-400 cursor-pointer"
            >
              Load Fake Apple Login Sample
            </button>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center gap-2.5 text-xs text-rose-200">
            <ShieldOff className="w-4 h-4 shrink-0 text-rose-400" />
            <span>
              Safety Policy: CYBERSHIELD AI never visits suspicious websites or submits any credentials.
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                  WEBSITE DOMAIN OR URL *
                </label>
                <input
                  type="text"
                  required
                  value={domainOrUrl}
                  onChange={(e) => setDomainOrUrl(e.target.value)}
                  placeholder="https://login-check-verify.xyz"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm font-mono-cyber text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                  CLAIMED BRAND / COMPANY (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={claimedBrand}
                  onChange={(e) => setClaimedBrand(e.target.value)}
                  placeholder="e.g. PayPal, Apple, Microsoft, Chase"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                  OBSERVED PAGE TITLE (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={pageTitle}
                  onChange={(e) => setPageTitle(e.target.value)}
                  placeholder="e.g. Verify your account urgently"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                />
              </div>
              <div>
                <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                  FORM ACTION TARGET DOMAIN (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={suspiciousFormAction}
                  onChange={(e) => setSuspiciousFormAction(e.target.value)}
                  placeholder="e.g. https://external-drop.top/collect"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm font-mono-cyber text-white outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-1">
              <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={asksForCredentials}
                  onChange={(e) => setAsksForCredentials(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400"
                />
                Page asks for username/password login
              </label>
              <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={asksForOtpOrPayment}
                  onChange={(e) => setAsksForOtpOrPayment(e.target.checked)}
                  className="w-4 h-4 accent-cyan-400"
                />
                Page requests OTP, banking PIN, or card details
              </label>
            </div>

            {error && <p className="text-xs text-rose-400 font-mono-cyber">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold text-sm hover:shadow-[0_0_24px_rgba(34,211,238,0.4)] transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? 'Evaluating Indicators...' : 'Detect Phishing Indicators'}
            </button>
          </form>
        </TiltCard3D>

        <ScanReportView report={report} />
      </div>
    </WorkspaceLayout>
  );
}
