import { useState } from 'react';
import { MessageSquareWarning, Send, Sparkles } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { ScanReportView } from '../components/ScanReportView';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

const SAMPLES = [
  {
    label: 'Bank KYC Scam SMS',
    channel: 'sms',
    sender: 'AX-BNKALT',
    message:
      'URGENT: Your bank account is suspended due to expired KYC! Update immediately at http://192.168.10.22/kyc-verify.xyz or reply with your OTP PIN within 2 hours.',
  },
  {
    label: 'Crypto Prize WhatsApp',
    channel: 'whatsapp',
    sender: '+44 7700 900123',
    message:
      'Congratulations! You won 2.5 BTC in our VIP giveaway! Send a $50 USDT activation fee to claim your guaranteed return now.',
  },
  {
    label: 'Legitimate Reminder',
    channel: 'email',
    sender: 'alerts@acmebank.com',
    message:
      'Your monthly e-statement is ready. Please sign in directly via your official mobile app to review transactions. Never share your OTP with anyone.',
  },
];

export function ScamDetectorPage() {
  const [channel, setChannel] = useState('sms');
  const [senderInfo, setSenderInfo] = useState('');
  const [message, setMessage] = useState('');
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.scanMessage({
        channel,
        sender_info: senderInfo.trim() || null,
        message: message.trim(),
      });
      setReport(res);
    } catch (err) {
      setError(err.message || 'Analysis failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <WorkspaceLayout title="AI Scam Message Detector" eyebrow="NLP + RULE ENGINE // MODULE A">
      <div className="space-y-6">
        <TiltCard3D maxTilt={2.5} className="glass-panel cyber-hud-corners rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-cyan-300">
              <MessageSquareWarning className="w-5 h-5" />
              <h2 className="font-display font-bold text-lg text-white">
                Analyze Suspicious SMS, Email, or WhatsApp Text
              </h2>
            </div>
            <div className="flex flex-wrap gap-2">
              {SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    setChannel(s.channel);
                    setSenderInfo(s.sender);
                    setMessage(s.message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/25 text-[11px] font-mono-cyber text-cyan-300 hover:border-cyan-400 transition cursor-pointer"
                >
                  <Sparkles className="w-3 h-3 inline mr-1" />
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleAnalyze} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                  MESSAGE CHANNEL
                </label>
                <select
                  value={channel}
                  onChange={(e) => setChannel(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                >
                  <option value="sms">SMS / Text Message</option>
                  <option value="email">Email</option>
                  <option value="whatsapp">WhatsApp / Chat</option>
                  <option value="other">Other Platform</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                  SENDER EMAIL OR PHONE (OPTIONAL)
                </label>
                <input
                  type="text"
                  value={senderInfo}
                  onChange={(e) => setSenderInfo(e.target.value)}
                  placeholder="e.g. support@paypal-alerts.gmail.com"
                  className="w-full rounded-xl bg-slate-950 border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                PASTE SUSPICIOUS MESSAGE CONTENT
              </label>
              <textarea
                rows={5}
                required
                minLength={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Paste the SMS, email, or WhatsApp text here. Never paste your own banking PINs or passwords."
                className="w-full rounded-xl bg-slate-950 border border-slate-700 px-4 py-3 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
            </div>

            {error && (
              <p className="text-xs text-rose-400 font-mono-cyber">{error}</p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold text-sm hover:shadow-[0_0_24px_rgba(34,211,238,0.4)] transition disabled:opacity-60 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              {loading ? 'Analyzing Patterns...' : 'Analyze Message'}
            </button>
          </form>
        </TiltCard3D>

        <ScanReportView report={report} />
      </div>
    </WorkspaceLayout>
  );
}
