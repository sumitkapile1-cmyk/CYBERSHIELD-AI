import { Link } from 'react-router-dom';
import { ShieldAlert, Terminal } from 'lucide-react';
import { CyberNavbar } from '../components/CyberNavbar';
import { CyberFooter } from '../components/CyberFooter';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#030712] cyber-grid-bg text-slate-100 flex flex-col">
      <CyberNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="glass-panel rounded-2xl p-8 sm:p-12 max-w-lg w-full text-center border border-rose-500/30 space-y-5">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-500/15 border border-rose-400/40 grid place-items-center text-rose-400">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <p className="font-mono-cyber text-xs tracking-widest text-rose-400 uppercase flex items-center justify-center gap-1.5">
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
        </div>
      </main>
      <CyberFooter />
    </div>
  );
}
