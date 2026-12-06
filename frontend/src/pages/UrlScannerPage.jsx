import { useState } from 'react';
import { Link2, Search, ShieldCheck } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { ScanReportView } from '../components/ScanReportView';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

const URL_SAMPLES = [
  { label: 'Suspicious Typosquat + Redirect', url: 'http://paypa1-secure.xyz/login?redirect=https://evil.top' },
  { label: 'IP-Based Phishing Link', url: 'http://198.51.100.45/banking/verify-kyc' },
  { label: 'Standard Domain (Inconclusive Test)', url: 'https://example.com/documentation' },
];

export function UrlScannerPage() {
  const [url, setUrl] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleScan = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.scanUrl({ url: url.trim() });
      setReport(res);
    } catch (err) {
      setError(err.message || 'URL scan failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceLayout title="Smart URL Scanner" eyebrow="STATIC LEXICAL & REPUTATION ENGINE // MODULE B">
      <div className="space-y-6">
        <TiltCard3D maxTilt={2.5} className="glass-panel cyber-hud-corners rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Link2 className="w-5 h-5 text-violet-400" />
              <h2 className="font-display font-bold text-lg text-white">
                Inspect Any Website URL Safely
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-400/30 text-[11px] font-mono-cyber text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5" /> Zero-Visit Static Inspection
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {URL_SAMPLES.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setUrl(s.url)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 border border-violet-500/30 text-[11px] font-mono-cyber text-violet-200 hover:border-violet-400 transition cursor-pointer"
              >
                {s.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleScan} className="space-y-4">
            <div>
              <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                TARGET URL
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  required
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://suspicious-domain.example/login"
                  className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-3 text-sm font-mono-cyber text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold text-sm hover:shadow-[0_0_24px_rgba(34,211,238,0.4)] transition disabled:opacity-60 cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  {loading ? 'Scanning...' : 'Scan URL'}
                </button>
              </div>
            </div>
            {error && <p className="text-xs text-rose-400 font-mono-cyber">{error}</p>}
          </form>
        </TiltCard3D>

        <ScanReportView report={report} />
      </div>
    </WorkspaceLayout>
  );
}
