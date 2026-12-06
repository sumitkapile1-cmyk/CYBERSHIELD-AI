import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { CyberNavbar } from '../components/CyberNavbar';
import { CyberFooter } from '../components/CyberFooter';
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

  useEffect(() => {
    api.getPublicStats().then(setStats).catch(() => setStats(null));
  }, []);

  return (
    <div className="min-h-screen bg-[#030712] cyber-grid-bg text-slate-100 flex flex-col">
      <CyberNavbar />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14 pb-20 grid lg:grid-cols-12 gap-10 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-400/30 text-cyan-300 text-xs font-mono-cyber">
              <Sparkles className="w-3.5 h-3.5" />
              CYBERSHIELD AI • NEXT-GEN THREAT INTELLIGENCE
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-display font-bold leading-[1.08] tracking-tight text-white">
              Your Digital World.{' '}
              <span className="neon-text-gradient">Protected by Intelligence.</span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              Detect online scams, phishing attacks, deceptive URLs, and weak passwords in seconds.
              Built with explainable AI, machine learning, and zero-execution static security analysis
              made simple for everyone.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/scam-detector"
                className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-violet-500 text-slate-950 font-bold text-sm hover:shadow-[0_0_30px_rgba(34,211,238,0.45)] transition"
              >
                Start Scanning
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl border border-cyan-500/35 bg-slate-900/70 text-cyan-200 font-semibold text-sm hover:border-cyan-400 transition"
              >
                Open Security Hub
              </Link>
            </div>

            <div className="flex flex-wrap gap-5 pt-3 text-xs font-mono-cyber text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Never executes malicious links
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Passwords never stored
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Explainable risk scoring
              </span>
            </div>
          </motion.div>

          {/* Clearly Labeled Illustrative Security Visualization */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="glass-panel rounded-2xl p-5 border border-cyan-400/25 relative overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
                <div className="flex items-center gap-2">
                  <Terminal className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-mono-cyber text-cyan-300">CYBERSHIELD // ENGINE HUD</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-violet-500/20 border border-violet-400/30 text-[10px] font-mono-cyber text-violet-200">
                  ILLUSTRATIVE DEMO
                </span>
              </div>

              <div className="space-y-3 font-mono-cyber text-xs">
                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800">
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>[SAMPLE] SMS Phishing Vector</span>
                    <span className="text-rose-400 font-bold">SCORE: 88/100</span>
                  </div>
                  <p className="text-slate-300 truncate">
                    "URGENT: Bank KYC suspended. Verify at http://192.168.1.4/kyc"
                  </p>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div className="h-full w-[88%] bg-gradient-to-r from-amber-400 to-rose-500" />
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950/90 border border-slate-800">
                  <div className="flex justify-between text-slate-400 mb-1">
                    <span>[SAMPLE] Domain Spoof Check</span>
                    <span className="text-orange-400 font-bold">TYPOSQUAT</span>
                  </div>
                  <p className="text-slate-300">
                    paypa1-verify.xyz → mimics official paypal.com
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-400/25">
                    <div className="flex items-center gap-1.5 text-cyan-300">
                      <Cpu className="w-3.5 h-3.5" />
                      <span>NLP + Rules</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1">Hybrid explainable scoring</p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-400/25">
                    <div className="flex items-center gap-1.5 text-emerald-300">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>Zero Fetch</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-1">Static URL & domain safety</p>
                  </div>
                </div>
              </div>
              <p className="text-[10px] font-mono-cyber text-slate-500 mt-4">
                * Visual preview uses sample threat scenarios. Run live scans inside any module.
              </p>
            </div>
          </motion.div>
        </section>

        {/* Live Platform Statistics (from real DB) */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
          <div className="glass-panel rounded-2xl p-6 sm:p-8 border border-cyan-500/20">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-cyan-400" />
                <h2 className="font-display font-bold text-lg text-white">Live Platform Telemetry</h2>
              </div>
              <span className="text-xs font-mono-cyber text-slate-400">
                SOURCE: REAL MONGODB RECORDS (ZERO SIMULATED COUNTS)
              </span>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800">
                <p className="text-xs font-mono-cyber text-slate-400">TOTAL SCANS RUN</p>
                <p className="text-3xl font-display font-bold text-cyan-300 mt-1">
                  {stats ? stats.total_scans : '—'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800">
                <p className="text-xs font-mono-cyber text-slate-400">SUSPICIOUS DETECTED</p>
                <p className="text-3xl font-display font-bold text-amber-300 mt-1">
                  {stats ? stats.suspicious_detected : '—'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800">
                <p className="text-xs font-mono-cyber text-slate-400">HIGH / CRITICAL THREATS</p>
                <p className="text-3xl font-display font-bold text-rose-400 mt-1">
                  {stats ? stats.high_risk_threats : '—'}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-slate-950/75 border border-slate-800">
                <p className="text-xs font-mono-cyber text-slate-400">SECURITY GUIDES</p>
                <p className="text-3xl font-display font-bold text-emerald-300 mt-1">
                  {stats ? stats.articles_count : '—'}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-mono-cyber tracking-[0.2em] uppercase text-cyan-400">
              DEFENSE MODULES
            </p>
            <h2 className="text-3xl font-display font-bold text-white mt-2">
              Complete Protection Suite
            </h2>
            <p className="text-slate-400 text-sm mt-2">
              Every module is engineered for clarity, privacy, and honest threat attribution.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <Link
                  key={f.to}
                  to={f.to}
                  className="glass-panel glass-panel-hover rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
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
                </Link>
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
            {STEPS.map((item) => (
              <div key={item.step} className="glass-panel rounded-2xl p-6 border border-violet-500/20">
                <span className="font-mono-cyber text-2xl font-bold text-cyan-400">{item.step}</span>
                <h3 className="font-display font-bold text-lg text-white mt-3">{item.title}</h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Security Awareness CTA */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
          <div className="glass-panel rounded-2xl p-8 border border-emerald-500/25 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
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
              <Link
                to="/awareness"
                className="px-5 py-3 rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-200 text-sm font-semibold hover:bg-emerald-500/25 transition"
              >
                Read Guides
              </Link>
              <Link
                to="/quiz"
                className="px-5 py-3 rounded-xl bg-cyan-400 text-slate-950 text-sm font-bold hover:bg-cyan-300 transition"
              >
                Take Cyber Quiz
              </Link>
            </div>
          </div>
        </section>
      </main>

      <CyberFooter />
    </div>
  );
}
