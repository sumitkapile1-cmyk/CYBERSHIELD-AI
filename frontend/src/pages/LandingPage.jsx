import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CyberLink } from '../components/CyberTransition';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  Cpu,
  KeyRound,
  Link2,
  MessageSquareWarning,
  Orbit,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { CyberNavbar } from '../components/CyberNavbar';
import { CyberFooter } from '../components/CyberFooter';
import { CyberGlobe3D } from '../components/CyberGlobe3D';
import { MatrixRainBg } from '../components/MatrixRainBg';
import { TiltCard3D } from '../components/TiltCard3D';
import { api } from '../utils/api';

const FEATURES = [
  {
    to: '/scam-detector',
    icon: MessageSquareWarning,
    title: 'AI Scam Message Detector',
    desc: 'Paste SMS, emails, or WhatsApp messages. Combines TF-IDF NLP classification with rule-based fraud indicators.',
    accent: 'text-cyan-400 border-cyan-500/30 bg-cyan-500/10',
  },
  {
    to: '/url-scanner',
    icon: Link2,
    title: 'Smart URL Scanner',
    desc: 'Inspects domains, open redirects, punycode homographs, and optional Safe Browsing intel without visiting the site.',
    accent: 'text-violet-400 border-violet-500/30 bg-violet-500/10',
  },
  {
    to: '/phishing-detector',
    icon: ShieldAlert,
    title: 'Phishing Website Guard',
    desc: 'Detects fake login indicators, brand impersonation, typosquatting, and risky credential-harvesting traits.',
    accent: 'text-rose-400 border-rose-500/30 bg-rose-500/10',
  },
  {
    to: '/password-checker',
    icon: KeyRound,
    title: 'Zero-Storage Password Lab',
    desc: 'Instant entropy and breach-pattern checks in memory. Passwords are never stored, logged, or saved to history.',
    accent: 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10',
  },
  {
    to: '/assistant',
    icon: Bot,
    title: 'AI Cybersecurity Assistant',
    desc: 'Ask security questions or attach a scan report for plain-English guidance, powered by AI API or local fallback.',
    accent: 'text-sky-400 border-sky-500/30 bg-sky-500/10',
  },
  {
    to: '/awareness',
    icon: BookOpen,
    title: 'Awareness Center & Quiz',
    desc: 'Practical guides on digital payment safety, phishing defense, and interactive quizzes with instant scoring.',
    accent: 'text-amber-400 border-amber-500/30 bg-amber-500/10',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Submit Suspicious Content',
    desc: 'Paste a message, URL, or domain indicator into any CYBERSHIELD scanner—nothing is executed or visited.',
  },
  {
    step: '02',
    title: 'Multi-Layer Threat Analysis',
    desc: 'Our hybrid engine runs NLP classification, lexical rules, and configured reputation APIs with clear attribution.',
  },
  {
    step: '03',
    title: 'Explainable Score & Defense',
    desc: 'Receive a 0–100 risk score, transparent breakdown of red flags, and clear next steps to stay safe.',
  },
];

export function LandingPage() {
  const [stats, setStats] = useState(null);
  const [quickMode, setQuickMode] = useState('message');
  const [quickInput, setQuickInput] = useState(
    'URGENT: Your bank account is suspended! Verify KYC immediately at http://192.168.10.22/kyc-verify.xyz or reply with OTP.'
  );
  const [quickReport, setQuickReport] = useState(null);
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState('');

  useEffect(() => {
    api.getPublicStats().then(setStats).catch(() => setStats(null));
  }, []);

  const runQuickScan = async (e) => {
    e.preventDefault();
    if (!quickInput.trim()) return;
    setQuickError('');
    setQuickLoading(true);
    try {
      const res =
        quickMode === 'url'
          ? await api.scanUrl({ url: quickInput.trim() })
          : await api.scanMessage({ channel: 'sms', message: quickInput.trim() });
      setQuickReport(res);
    } catch (err) {
      setQuickError(err.message || 'Scan failed.');
    } finally {
      setQuickLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#02050d] cyber-grid-bg text-slate-100 flex flex-col relative">
      <MatrixRainBg opacity={0.14} />
      <CyberNavbar />

      <main className="flex-1 relative z-10">
        {/* 3D Cyber Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-20 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/35 text-cyan-300 text-xs font-mono-cyber shadow-[0_0_20px_rgba(34,211,238,0.2)]">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
              <span>CYBERSHIELD_CORE // NEURAL THREAT GRID ACTIVE</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold leading-[1.06] tracking-tight text-white">
              Your Digital World.{' '}
              <span className="neon-text-gradient">Protected by Intelligence.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Detect online scams, phishing attacks, deceptive URLs, and weak passwords in seconds.
              Built with explainable AI, machine learning, and zero-execution static security analysis
              made simple for everyone.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <CyberLink
                to="/scam-detector"
                className="group inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-violet-500 text-slate-950 font-bold text-sm hover:shadow-[0_0_34px_rgba(34,211,238,0.55)] transition transform hover:-translate-y-0.5"
              >
                <Sparkles className="w-4 h-4" />
                Start Scanning
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </CyberLink>
              <CyberLink
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-cyan-500/40 bg-slate-900/75 text-cyan-200 font-semibold text-sm hover:border-cyan-300 hover:shadow-[0_0_24px_rgba(34,211,238,0.25)] transition"
              >
                Open Security Hub
              </CyberLink>
            </div>

            <div className="flex flex-wrap gap-5 pt-3 text-xs font-mono-cyber text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Never executes malicious links
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Passwords never stored
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Explainable 0–100 scoring
              </span>
            </div>
          </motion.div>

          {/* Interactive 3D WebGL Cyber Defense Core + Clearly Labeled Illustrative HUD */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="glass-panel holo-pulse cyber-scanline cyber-hud-corners rounded-2xl p-5 border border-cyan-400/35 relative">
              <div className="flex items-center justify-between border-b border-slate-800/90 pb-3 mb-3">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-mono-cyber text-cyan-300">3D DEFENSE CORE // INTERACTIVE</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/35 text-[10px] font-mono-cyber text-violet-200">
                  ILLUSTRATIVE 3D DEMO
                </span>
              </div>

              {/* Real Three.js 3D Interactive Shield Sphere */}
              <div className="relative h-64 sm:h-72 w-full rounded-xl bg-slate-950/60 border border-cyan-500/15 overflow-hidden">
                <CyberGlobe3D />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between pointer-events-none">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/85 border border-cyan-500/30 text-[10px] font-mono-cyber text-cyan-300">
                    <Orbit className="w-3 h-3 animate-spin" /> DRAG TO ROTATE 3D SHIELD
                  </span>
                  <span className="px-2 py-1 rounded-lg bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-mono-cyber text-emerald-300">
                    WEBGL 60FPS
                  </span>
                </div>
              </div>

              {/* Sample Threat Signal Stream */}
              <div className="mt-3.5 space-y-2.5 font-mono-cyber text-xs">
                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800/90">
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>[SAMPLE] SMS Phishing Vector</span>
                    <span className="text-rose-400 font-bold">SCORE: 88/100</span>
                  </div>
                  <p className="text-slate-300 truncate">
                    "URGENT: Bank KYC suspended. Verify at http://192.168.1.4/kyc"
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-400/25">
                    <div className="flex items-center gap-1.5 text-cyan-300">
                      <Cpu className="w-3.5 h-3.5" />
                      <span>NLP + Rules</span>
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-400/25">
                    <div className="flex items-center gap-1.5 text-emerald-300">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Zero-Visit Scan</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        {/* Live Platform Statistics */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
            className="glass-panel cyber-hud-corners rounded-2xl p-6 sm:p-8 border border-cyan-500/25"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-400" />
                <h2 className="font-display font-bold text-lg text-white">Live Platform Telemetry</h2>
              </div>
              <span className="text-xs font-mono-cyber text-slate-400">
                REAL APPLICATION TELEMETRY
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <TiltCard3D className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
                <p className="text-xs font-mono-cyber text-slate-400">TOTAL SCANS RUN</p>
                <p className="text-3xl font-display font-bold text-cyan-300 mt-1">
                  {stats ? stats.total_scans : '—'}
                </p>
              </TiltCard3D>
              <TiltCard3D className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
                <p className="text-xs font-mono-cyber text-slate-400">SUSPICIOUS DETECTED</p>
                <p className="text-3xl font-display font-bold text-amber-300 mt-1">
                  {stats ? stats.suspicious_detected : '—'}
                </p>
              </TiltCard3D>
              <TiltCard3D className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
                <p className="text-xs font-mono-cyber text-slate-400">HIGH / CRITICAL THREATS</p>
                <p className="text-3xl font-display font-bold text-rose-400 mt-1">
                  {stats ? stats.high_risk_threats : '—'}
                </p>
              </TiltCard3D>
              <TiltCard3D className="rounded-xl bg-slate-950/80 border border-slate-800 p-4">
                <p className="text-xs font-mono-cyber text-slate-400">SECURITY GUIDES</p>
                <p className="text-3xl font-display font-bold text-emerald-300 mt-1">
                  {stats ? stats.articles_count : '—'}
                </p>
              </TiltCard3D>
            </div>
          </motion.div>
        </section>

        {/* Instant Live Threat Analyzer Sandbox */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <TiltCard3D maxTilt={2} className="glass-panel cyber-hud-corners rounded-2xl p-6 sm:p-8 border border-violet-500/30">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
              <div>
                <p className="text-xs font-mono-cyber uppercase text-violet-400">
                  LIVE INTERACTIVE SANDBOX
                </p>
                <h2 className="text-2xl font-display font-bold text-white mt-1">
                  Test Real-Time Threat Detection Right Now
                </h2>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setQuickMode('message');
                    setQuickInput(
                      'URGENT: Your bank account is suspended! Verify KYC immediately at http://192.168.10.22/kyc-verify.xyz or reply with OTP.'
                    );
                    setQuickReport(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-mono-cyber cursor-pointer transition ${
                    quickMode === 'message'
                      ? 'bg-cyan-500/20 border border-cyan-400/50 text-cyan-200'
                      : 'bg-slate-900 border border-slate-800 text-slate-300'
                  }`}
                >
                  Scam Message Mode
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQuickMode('url');
                    setQuickInput('http://paypa1-secure.xyz/login?redirect=https://evil.top');
                    setQuickReport(null);
                  }}
                  className={`px-3.5 py-2 rounded-xl text-xs font-mono-cyber cursor-pointer transition ${
                    quickMode === 'url'
                      ? 'bg-violet-500/20 border border-violet-400/50 text-violet-200'
                      : 'bg-slate-900 border border-slate-800 text-slate-300'
                  }`}
                >
                  URL Scanner Mode
                </button>
              </div>
            </div>

            <form onSubmit={runQuickScan} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={quickInput}
                onChange={(e) => setQuickInput(e.target.value)}
                placeholder={quickMode === 'url' ? 'Enter a URL to inspect...' : 'Paste a suspicious SMS or email...'}
                className="flex-1 rounded-xl bg-slate-950 border border-slate-700 px-4 py-3 text-sm font-mono-cyber text-white outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                disabled={quickLoading}
                className="px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold text-sm hover:shadow-[0_0_24px_rgba(34,211,238,0.45)] transition disabled:opacity-60 cursor-pointer shrink-0"
              >
                {quickLoading ? 'Analyzing...' : 'Run Live Scan'}
              </button>
            </form>

            {quickError && <p className="text-xs font-mono-cyber text-rose-400 mt-3">{quickError}</p>}

            {quickReport && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-5 p-4 rounded-xl bg-slate-950/85 border border-cyan-500/30 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{quickReport.verdict_label}</span>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-mono-cyber font-bold ${
                      quickReport.risk_score >= 55
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                        : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                    }`}
                  >
                    RISK SCORE: {quickReport.risk_score}/100 ({quickReport.risk_level})
                  </span>
                </div>
                <p className="text-xs text-slate-300">{quickReport.explanation}</p>
                {quickReport.findings?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {quickReport.findings.map((f, i) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[11px] font-mono-cyber text-cyan-200"
                      >
                        [{f.severity}] {f.title}
                      </span>
                    ))}
                  </div>
                )}
              </motion.div>
            )}
          </TiltCard3D>
        </section>

        {/* 3D Tilt Features Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-mono-cyber tracking-[0.2em] uppercase text-cyan-400">
              DEFENSE MODULES
            </p>
            <h2 className="text-3xl font-display font-bold text-white mt-2">
              Complete Protection Suite
            </h2>
            <p className="text-slate-400 text-sm mt-2">
              Interactive 3D cyber modules engineered for clarity, privacy, and honest threat attribution.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f, idx) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.to}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                >
                  <TiltCard3D className="glass-panel rounded-2xl p-6 h-full border border-cyan-500/20 hover:border-cyan-400/50 transition-colors">
                    <CyberLink to={f.to} className="flex flex-col justify-between gap-4 h-full">
                      <div>
                        <span className={`w-11 h-11 rounded-xl border grid place-items-center mb-4 ${f.accent}`}>
                          <Icon className="w-5 h-5" />
                        </span>
                        <h3 className="font-display font-bold text-lg text-white">{f.title}</h3>
                        <p className="text-sm text-slate-300 mt-2 leading-relaxed">{f.desc}</p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono-cyber text-cyan-300">
                        Launch Module <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </CyberLink>
                  </TiltCard3D>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* How It Works */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <div className="mb-10">
            <p className="text-xs font-mono-cyber tracking-[0.2em] uppercase text-violet-400">
              ARCHITECTURE PIPELINE
            </p>
            <h2 className="text-3xl font-display font-bold text-white mt-2">How CYBERSHIELD Works</h2>
          </div>

          <div className="grid md:grid-cols-3 gap-5">
            {STEPS.map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.08 }}
              >
                <TiltCard3D className="glass-panel rounded-2xl p-6 h-full border border-violet-500/25">
                  <span className="font-mono-cyber text-2xl font-bold text-cyan-400">{item.step}</span>
                  <h3 className="font-display font-bold text-lg text-white mt-3">{item.title}</h3>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">{item.desc}</p>
                </TiltCard3D>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Security & AI Architecture Matrix */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
          <div className="mb-8">
            <p className="text-xs font-mono-cyber tracking-[0.2em] uppercase text-cyan-400">
              ENGINEERING GUARANTEES
            </p>
            <h2 className="text-3xl font-display font-bold text-white mt-2">
              Explainable AI &amp; Privacy-First Architecture
            </h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                tag: 'ZERO-EXECUTION',
                title: 'Static URL Inspection',
                desc: 'Analyzes punycode, typosquatting, open redirects & IP literals without ever visiting target sites.',
              },
              {
                tag: 'ZERO-STORAGE',
                title: 'Private Password Lab',
                desc: 'Entropy, breach-list & crack-time checks run strictly in-memory—never stored or logged.',
              },
              {
                tag: 'HYBRID ML + RULES',
                title: 'Transparent Scoring',
                desc: 'Combines TF-IDF NLP classification with deterministic rules and honest inconclusive notices.',
              },
              {
                tag: 'JWT + RBAC',
                title: 'Hardened API Security',
                desc: 'Bcrypt password hashing, SlowAPI rate limiting, strict user isolation & admin RBAC.',
              },
            ].map((item) => (
              <TiltCard3D key={item.tag} className="glass-panel rounded-2xl p-5 border border-cyan-500/20">
                <span className="text-[10px] font-mono-cyber px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
                  {item.tag}
                </span>
                <h3 className="font-display font-bold text-base text-white mt-3">{item.title}</h3>
                <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">{item.desc}</p>
              </TiltCard3D>
            ))}
          </div>
        </section>

        {/* Security Awareness CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <TiltCard3D maxTilt={4} className="glass-panel cyber-hud-corners rounded-2xl p-8 border border-emerald-500/30">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="max-w-2xl space-y-2">
                <p className="text-xs font-mono-cyber uppercase text-emerald-400">
                  CYBERSECURITY AWARENESS CENTER
                </p>
                <h2 className="text-2xl font-display font-bold text-white">
                  Knowledge is Your Strongest Firewall
                </h2>
                <p className="text-sm text-slate-300">
                  Explore beginner-friendly guides on phishing, UPI/digital payment fraud, safe browsing,
                  and test your reflexes in our interactive cybersecurity quiz.
                </p>
              </div>
              <div className="flex flex-wrap gap-3 shrink-0">
                <CyberLink
                  to="/awareness"
                  className="px-5 py-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-sm font-semibold hover:bg-emerald-500/25 transition"
                >
                  Read Guides
                </CyberLink>
                <CyberLink
                  to="/quiz"
                  className="px-5 py-3 rounded-xl bg-cyan-400 text-slate-950 text-sm font-bold hover:bg-cyan-300 transition"
                >
                  Take Cyber Quiz
                </CyberLink>
              </div>
            </div>
          </TiltCard3D>
        </section>
      </main>

      <CyberFooter />
    </div>
  );
}
