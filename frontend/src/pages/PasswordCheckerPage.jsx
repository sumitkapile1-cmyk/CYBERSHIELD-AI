import { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, CheckCircle2, Copy, Eye, EyeOff, KeyRound, Lock, RefreshCw, ShieldCheck, XCircle } from 'lucide-react';
import { WorkspaceLayout } from '../components/WorkspaceLayout';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

const PASSPHRASE_WORDS = [
  'Cobalt', 'Lantern', 'Orbit', 'Matrix', 'Vertex', 'Cipher', 'Quantum', 'Falcon',
  'Horizon', 'Nebula', 'Glacier', 'Vector', 'Beacon', 'Shield', 'Prism', 'Nova',
];

function generateSecurePassphrase() {
  const bytes = new Uint32Array(5);
  crypto.getRandomValues(bytes);
  const w1 = PASSPHRASE_WORDS[bytes[0] % PASSPHRASE_WORDS.length];
  const w2 = PASSPHRASE_WORDS[bytes[1] % PASSPHRASE_WORDS.length];
  const w3 = PASSPHRASE_WORDS[bytes[2] % PASSPHRASE_WORDS.length];
  const num = (bytes[3] % 90) + 10;
  const syms = '!@#$%^&*';
  const sym = syms[bytes[4] % syms.length];
  return `${w1}-${w2}-${w3}-${num}${sym}`;
}

const STRENGTH_COLORS = {
  Weak: 'from-rose-500 to-red-600 text-rose-300 border-rose-500/40 bg-rose-500/15',
  Medium: 'from-amber-400 to-orange-500 text-amber-300 border-amber-500/40 bg-amber-500/15',
  Strong: 'from-cyan-400 to-blue-500 text-cyan-300 border-cyan-500/40 bg-cyan-500/15',
  'Very Strong': 'from-emerald-400 to-cyan-400 text-emerald-300 border-emerald-500/40 bg-emerald-500/15',
};

export function PasswordCheckerPage() {
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const runEvaluation = async (candidate) => {
    if (!candidate) return;
    setLoading(true);
    try {
      const res = await api.checkPassword({ password: candidate });
      setResult(res);
    } finally {
      setLoading(false);
    }
  };

  const handleCheck = async (e) => {
    e.preventDefault();
    await runEvaluation(password);
  };

  const handleGenerate = async () => {
    const generated = generateSecurePassphrase();
    setPassword(generated);
    setShowPw(true);
    await runEvaluation(generated);
  };

  const handleCopy = async () => {
    if (!password) return;
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const badgeClass = result ? STRENGTH_COLORS[result.strength] : '';

  return (
    <WorkspaceLayout title="Password Security Checker" eyebrow="ZERO-STORAGE ENTROPY LAB // MODULE D">
      <div className="space-y-6">
        <TiltCard3D maxTilt={2.5} className="glass-panel cyber-hud-corners rounded-2xl p-6 space-y-5">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/30 flex items-start gap-3">
            <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-emerald-100">
              <strong className="text-emerald-300">Zero-Persistence Privacy Guarantee:</strong>{' '}
              Passwords tested here are evaluated strictly in-memory and are NEVER stored in the database,
              logged, or added to your Scan History.
            </div>
          </div>

          <form onSubmit={handleCheck} className="space-y-4">
            <div>
              <label className="block text-xs font-mono-cyber text-slate-400 mb-1.5">
                TEST PASSWORD STRENGTH
              </label>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPw ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter a password to evaluate..."
                    required
                    className="w-full rounded-xl bg-slate-950 border border-slate-700 pl-10 pr-11 py-3 text-sm font-mono-cyber text-white outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw(!showPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-cyan-300 cursor-pointer"
                    aria-label={showPw ? 'Hide password' : 'Show password'}
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <button
                  type="submit"
                  disabled={loading || !password}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-bold text-sm hover:shadow-[0_0_24px_rgba(16,185,129,0.35)] transition disabled:opacity-60 cursor-pointer"
                >
                  {loading ? 'Evaluating...' : 'Analyze Strength'}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleGenerate}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-xs font-mono-cyber text-cyan-200 hover:bg-cyan-500/25 transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Generate Cryptographic Passphrase
              </button>
              {password && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-mono-cyber text-slate-200 hover:border-cyan-400/40 transition cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              )}
            </div>
          </form>
        </TiltCard3D>

        {result && (
          <motion.div
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
          >
            <TiltCard3D maxTilt={2.5} className="glass-panel rounded-2xl p-6 space-y-6 border border-cyan-500/25">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
              <div>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono-cyber font-bold border ${badgeClass}`}>
                  <ShieldCheck className="w-3.5 h-3.5" />
                  {result.strength.toUpperCase()}
                </span>
                <p className="text-xs font-mono-cyber text-slate-400 mt-2">
                  ENTROPY: {result.entropy_bits} bits • EST. OFFLINE CRACK TIME: {result.estimated_crack_time}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-mono-cyber text-slate-400">STRENGTH SCORE</p>
                <p className="text-3xl font-display font-bold text-white">{result.score}/100</p>
              </div>
            </div>

            <div className="w-full h-3 rounded-full bg-slate-900 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.max(5, result.score)}%` }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className={`h-full rounded-full bg-gradient-to-r ${badgeClass}`}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <p className="text-xs font-mono-cyber uppercase text-rose-400">Detected Weaknesses</p>
                {result.weaknesses.length === 0 ? (
                  <p className="text-sm text-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> No common structural weaknesses detected.
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {result.weaknesses.map((w, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                        <XCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5">
                <p className="text-xs font-mono-cyber uppercase text-emerald-400">Improvement Suggestions</p>
                <ul className="space-y-2">
                  {result.suggestions.map((s, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <p className="text-[11px] font-mono-cyber text-slate-400">{result.privacy_notice}</p>
            </TiltCard3D>
          </motion.div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
