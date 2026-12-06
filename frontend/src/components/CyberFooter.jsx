import { Github, Globe, Lock, Shield, Terminal } from 'lucide-react';
import { CyberLink } from './CyberTransition';

export function CyberFooter() {
  return (
    <footer className="cyber-footer mt-16">
      <div className="cyber-footer-glow" aria-hidden="true">
        <svg viewBox="0 0 1200 500" preserveAspectRatio="xMidYMax slice" className="w-full h-full">
          <defs>
            <radialGradient id="cyberFooterGlow" cx="50%" cy="100%" r="72%">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.28" />
              <stop offset="42%" stopColor="#7c3aed" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#030712" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1200" height="500" fill="url(#cyberFooterGlow)" />
        </svg>
      </div>

      <section className="relative z-10 max-w-5xl mx-auto flex flex-col items-center gap-7">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-400/40 grid place-items-center text-cyan-300">
            <Shield className="w-4 h-4" />
          </span>
          <span className="font-display font-bold tracking-wider text-sm text-slate-100">
            CYBERSHIELD <span className="text-cyan-400">AI</span>
          </span>
        </div>

        <ul className="cyber-footer-socials flex gap-3" aria-label="Security resources">
          <li>
            <CyberLink to="/scam-detector" data-tooltip="Scam Detector" aria-label="Scam Detector">
              <Terminal className="w-4 h-4" />
            </CyberLink>
          </li>
          <li>
            <CyberLink to="/url-scanner" data-tooltip="URL Scanner" aria-label="URL Scanner">
              <Globe className="w-4 h-4" />
            </CyberLink>
          </li>
          <li>
            <CyberLink to="/password-checker" data-tooltip="Password Lab" aria-label="Password Lab">
              <Lock className="w-4 h-4" />
            </CyberLink>
          </li>
          <li>
            <a
              href="https://owasp.org/"
              target="_blank"
              rel="noreferrer"
              data-tooltip="OWASP Standards"
              aria-label="OWASP Standards"
            >
              <Github className="w-4 h-4" />
            </a>
          </li>
        </ul>

        <ul className="cyber-footer-links flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-slate-300" aria-label="Footer navigation">
          <li><CyberLink to="/" className="hover:text-cyan-300 transition">Home</CyberLink></li>
          <li><CyberLink to="/scam-detector" className="hover:text-cyan-300 transition">Scam AI</CyberLink></li>
          <li><CyberLink to="/url-scanner" className="hover:text-cyan-300 transition">URL Scanner</CyberLink></li>
          <li><CyberLink to="/phishing-detector" className="hover:text-cyan-300 transition">Phishing Guard</CyberLink></li>
          <li><CyberLink to="/awareness" className="hover:text-cyan-300 transition">Awareness</CyberLink></li>
          <li><CyberLink to="/quiz" className="hover:text-cyan-300 transition">Quiz</CyberLink></li>
          <li><CyberLink to="/assistant" className="hover:text-cyan-300 transition">AI Assistant</CyberLink></li>
        </ul>

        <p className="text-xs font-mono-cyber text-cyan-300/70 text-center">
          © {new Date().getFullYear()} CYBERSHIELD AI • Explainable Threat Detection • Never guarantees 100% immunity
        </p>
      </section>
    </footer>
  );
}
