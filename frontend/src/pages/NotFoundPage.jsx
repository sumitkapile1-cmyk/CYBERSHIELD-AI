import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ShieldAlert, Terminal } from 'lucide-react';
import { CyberNavbar } from '../components/CyberNavbar';
import { CyberFooter } from '../components/CyberFooter';
import { MatrixRainBg } from '../components/MatrixRainBg';
import { CyberGlobe3D } from '../components/CyberGlobe3D';
import { TiltCard3D } from '../components/TiltCard3D';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#02050d] cyber-grid-bg text-slate-100 flex flex-col relative">
      <MatrixRainBg opacity={0.14} />
      <CyberNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16 relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-lg w-full"
        >
          <TiltCard3D maxTilt={4} className="glass-panel cyber-hud-corners rounded-2xl p-8 sm:p-10 text-center border border-rose-500/35 space-y-5">
            <div className="w-36 h-36 mx-auto rounded-full bg-slate-950/75 border border-rose-500/30 overflow-hidden">
              <CyberGlobe3D />
            </div>
            <p className="font-mono-cyber text-xs tracking-widest text-rose-400 uppercase flex items-center justify-center gap-1.5">
              <ShieldAlert className="w-3.5 h-3.5" />
              <Terminal className="w-3.5 h-3.5" /> ERR_ROUTE_NOT_FOUND // 404
            </p>
            <h1 className="text-4xl font-display font-bold text-white">Sector Not Found</h1>
            <p className="text-sm text-slate-300">
              The requested node does not exist on the CYBERSHIELD AI grid or was moved.
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link
                to="/"
                className="px-5 py-2.5 rounded-xl bg-cyan-400 text-slate-950 text-sm font-bold hover:bg-cyan-300 transition"
              >
                Return Home
              </Link>
              <Link
                to="/dashboard"
                className="px-5 py-2.5 rounded-xl border border-cyan-500/35 text-cyan-200 text-sm font-semibold hover:bg-cyan-500/10 transition"
              >
                Security Hub
              </Link>
            </div>
          </TiltCard3D>
        </motion.div>
      </main>
      <CyberFooter />
    </div>
  );
}
