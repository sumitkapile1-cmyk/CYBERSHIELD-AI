import { motion } from 'framer-motion';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  AlertTriangle,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Info,
  Printer,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { TiltCard3D } from './TiltCard3D';

const RISK_THEME = {
  Low: {
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
    ring: 'text-emerald-400',
    bar: 'from-emerald-400 to-cyan-400',
    icon: ShieldCheck,
  },
  Medium: {
    badge: 'bg-amber-500/15 text-amber-300 border-amber-400/35',
    ring: 'text-amber-400',
    bar: 'from-amber-400 to-orange-400',
    icon: AlertTriangle,
  },
  High: {
    badge: 'bg-orange-500/15 text-orange-300 border-orange-400/40',
    ring: 'text-orange-400',
    bar: 'from-orange-500 to-rose-500',
    icon: ShieldAlert,
  },
  Critical: {
    badge: 'bg-rose-500/15 text-rose-300 border-rose-500/50',
    ring: 'text-rose-400',
    bar: 'from-rose-500 to-fuchsia-500',
    icon: AlertOctagon,
  },
};

const SOURCE_LABELS = {
  rule_based_indicators: 'Rule-Based Indicators',
  ml_nlp_classifier: 'ML / NLP Classifier',
  external_threat_intel_api: 'Threat Intel API',
  ai_api_assessment: 'AI API Assessment',
  hybrid_local_engine: 'Hybrid Local Engine',
  inconclusive: 'Inconclusive / No Match',
};

export function ScanReportView({ report }) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  if (!report) return null;

  const theme = RISK_THEME[report.risk_level] || RISK_THEME.Low;
  const Icon = theme.icon;

  const handleCopyReport = async () => {
    const summary = [
      `CYBERSHIELD AI — THREAT REPORT`,
      `Target: ${report.target_summary}`,
      `Risk Score: ${report.risk_score}/100 (${report.risk_level})`,
      `Verdict: ${report.verdict_label}`,
      `Explanation: ${report.explanation}`,
      `Indicators:`,
      ...(report.findings || []).map((f) => `- [${f.severity}] ${f.title}: ${f.detail}`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybershield-${report.scan_type}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
    >
      <TiltCard3D maxTilt={2.5} className="glass-panel cyber-hud-corners rounded-2xl p-6 border border-cyan-500/30">
        <div className="space-y-6">
          {/* Header Summary */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-slate-800/80 pb-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono-cyber font-semibold border ${theme.badge}`}>
                  <Icon className="w-3.5 h-3.5" />
                  {report.risk_level.toUpperCase()} RISK
                </span>
                {report.ml_confidence != null && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono-cyber bg-violet-500/15 text-violet-300 border border-violet-400/30">
                    <Cpu className="w-3.5 h-3.5" />
                    NLP Confidence: {report.ml_confidence}%
                  </span>
                )}
                {report.saved_to_history && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-mono-cyber bg-cyan-500/10 text-cyan-300 border border-cyan-400/25">
                    <CheckCircle2 className="w-3 h-3" /> Saved to History
                  </span>
                )}
              </div>
              <h2 className="text-xl font-display font-bold text-white">{report.verdict_label}</h2>
              <p className="text-xs font-mono-cyber text-slate-400 break-all">
                TARGET: {report.target_summary}
              </p>
            </div>

            {/* Numeric Score with Smooth Animated Gauge */}
            <div className="flex items-center gap-4 bg-slate-950/75 border border-slate-800 rounded-2xl px-5 py-3.5 shrink-0">
              <div className="text-right">
                <p className="text-[11px] font-mono-cyber uppercase text-slate-400">Risk Score</p>
                <p className={`text-3xl font-display font-bold ${theme.ring}`}>
                  {report.risk_score}
                  <span className="text-sm text-slate-500 font-normal">/100</span>
                </p>
              </div>
              <div className="w-24 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(4, report.risk_score)}%` }}
                  transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                  className={`h-full rounded-full bg-gradient-to-r ${theme.bar}`}
                />
              </div>
            </div>
          </div>

          {report.inconclusive_notice && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-cyan-500/10 border border-cyan-400/30 text-sm text-cyan-100">
              <Info className="w-5 h-5 text-cyan-300 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-cyan-200">Inconclusive — Not a Guarantee of Safety</p>
                <p className="text-slate-300 text-xs mt-1 leading-relaxed">{report.inconclusive_notice}</p>
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono-cyber text-slate-400 mr-1">DETECTION LAYERS:</span>
            {(report.analysis_sources || []).map((src) => (
              <span
                key={src}
                className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono-cyber text-slate-300"
              >
                {SOURCE_LABELS[src] || src}
              </span>
            ))}
            {report.external_api_status &&
              Object.entries(report.external_api_status).map(([k, v]) => (
                <span
                  key={k}
                  className="px-2.5 py-1 rounded-lg bg-slate-950 border border-cyan-500/20 text-[11px] font-mono-cyber text-cyan-300/80"
                >
                  {k}: {v}
                </span>
              ))}
          </div>

          <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800">
            <p className="text-xs font-mono-cyber uppercase text-cyan-400 mb-1.5">Analysis Summary</p>
            <p className="text-sm text-slate-200 leading-relaxed">{report.explanation}</p>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-mono-cyber uppercase text-cyan-400">
              Detected Indicators ({report.findings?.length || 0})
            </p>
            {report.findings && report.findings.length > 0 ? (
              <div className="grid gap-3">
                {report.findings.map((f, idx) => {
                  const fTheme = RISK_THEME[f.severity] || RISK_THEME.Medium;
                  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cybershield-${report.scan_type}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.28, delay: idx * 0.05 }}
                      className="p-4 rounded-xl bg-slate-950/75 border border-slate-800/90 flex flex-col sm:flex-row sm:items-start justify-between gap-2"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono-cyber border ${fTheme.badge}`}>
                            {f.severity}
                          </span>
                          <span className="text-xs font-mono-cyber text-slate-400">{f.category}</span>
                          <span className="text-[11px] font-mono-cyber text-violet-300/80">
                            [{SOURCE_LABELS[f.source] || f.source}]
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-white mt-1.5">{f.title}</p>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">{f.detail}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">
                No explicit threat signatures or high-risk rules matched this input.
              </p>
            )}
          </div>

          <div className="space-y-2.5">
            <p className="text-xs font-mono-cyber uppercase text-emerald-400">Safety Recommendations</p>
            <ul className="space-y-2">
              {(report.recommendations || []).map((rec, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-[11px] text-slate-400 max-w-xl">{report.disclaimer}</p>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleCopyReport}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono-cyber hover:border-cyan-400/50 transition cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied!' : 'Copy Report'}
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono-cyber hover:border-violet-400/50 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono-cyber hover:border-emerald-400/50 transition cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                PDF
              </button>
              {report.id && (
                <button
                  type="button"
                  onClick={() => navigate(`/assistant?scanId=${report.id}`)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 text-xs font-mono-cyber font-semibold hover:bg-cyan-500/25 transition cursor-pointer"
                >
                  <Bot className="w-4 h-4" />
                  Ask AI About This Report
                </button>
              )}
            </div>
          </div>
        </div>
      </TiltCard3D>
    </motion.div>
  );
}
