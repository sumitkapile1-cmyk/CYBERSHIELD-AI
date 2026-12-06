import { useState } from 'react';
import { motion } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import { CyberLink, useCyberNavigate } from './CyberTransition';
import {
  BookOpen,
  Bot,
  GraduationCap,
  History,
  KeyRound,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  MessageSquareWarning,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { CyberSidebar } from './CyberSidebar';
import { CyberNotchDock } from './CyberNotchDock';
import { CyberFooter } from './CyberFooter';
import { MatrixRainBg } from './MatrixRainBg';
import { CyberGlobe3D } from './CyberGlobe3D';

export function WorkspaceLayout({ title, eyebrow = 'CYBERSHIELD // OPS', children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useCyberNavigate();

  const mobileLinks = [
    { to: '/dashboard', label: 'Security Hub', icon: LayoutDashboard },
    { to: '/scam-detector', label: 'Scam AI', icon: MessageSquareWarning },
    { to: '/url-scanner', label: 'URL Scanner', icon: Link2 },
    { to: '/phishing-detector', label: 'Phishing Check', icon: ShieldAlert },
    { to: '/password-checker', label: 'Password Lab', icon: KeyRound },
    { to: '/assistant', label: 'AI Assistant', icon: Bot },
    { to: '/history', label: 'Scan History', icon: History },
    { to: '/awareness', label: 'Awareness Center', icon: BookOpen },
    { to: '/quiz', label: 'Cyber Quiz', icon: GraduationCap },
    { to: '/profile', label: 'Profile', icon: UserRound },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Admin Console', icon: Terminal }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#02050d] cyber-grid-bg text-slate-100 flex flex-col relative">
      <MatrixRainBg opacity={0.1} />
      <CyberSidebar open={sidebarOpen} setOpen={setSidebarOpen} />

      {/* Mobile Top Header */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-cyan-500/20 bg-[#050a16]/90 backdrop-blur-xl px-4 h-14 flex items-center justify-between">
        <CyberLink to="/" className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-cyan-400" />
          <span className="font-display font-bold text-sm tracking-wider">
            CYBERSHIELD <span className="text-cyan-400">AI</span>
          </span>
        </CyberLink>
        <div className="flex items-center gap-2">
          {!user && (
            <CyberLink
              to="/login"
              className="px-3 py-1 rounded-lg bg-cyan-500/15 border border-cyan-400/30 text-xs text-cyan-300 font-semibold"
            >
              Sign In
            </CyberLink>
          )}
          <button
            type="button"
            onClick={() => setMobileDrawer(!mobileDrawer)}
            className="p-2 rounded-lg border border-cyan-500/25 text-cyan-300"
            aria-label="Open menu"
          >
            {mobileDrawer ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {mobileDrawer && (
        <div className="lg:hidden fixed inset-0 top-14 z-50 bg-[#030712]/95 backdrop-blur-xl p-4 overflow-y-auto">
          <div className="space-y-1.5">
            {mobileLinks.map((item) => {
              const Icon = item.icon;
              const active = location.pathname === item.to;
              return (
                <CyberLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileDrawer(false)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium ${
                    active
                      ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </CyberLink>
              );
            })}
            {user && (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  setMobileDrawer(false);
                  navigate('/login');
                }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-rose-300 hover:bg-rose-500/10"
              >
                <LogOut className="w-4 h-4" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area shifted cleanly beside floating sidebar on desktop */}
      <div
        className={`relative z-10 flex-1 flex flex-col transition-[padding] duration-300 ease-out ${
          sidebarOpen ? 'lg:pl-[304px]' : 'lg:pl-[118px]'
        }`}
      >
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-6 pb-10">
          {title && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="mb-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-cyan-500/20 pb-5"
            >
              <div className="flex items-center gap-4">
                <div className="hidden sm:block w-16 h-16 rounded-2xl bg-slate-950/75 border border-cyan-500/30 overflow-hidden shrink-0 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
                  <CyberGlobe3D />
                </div>
                <div>
                  <p className="text-[11px] font-mono-cyber tracking-[0.2em] uppercase text-cyan-400">
                    {eyebrow}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
                    {title}
                  </h1>
                </div>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/80 border border-cyan-500/25 text-xs font-mono-cyber text-slate-300 self-start sm:self-auto">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                {user ? `NODE: ${user.email}` : 'MODE: GUEST_SANDBOX'}
              </div>
            </motion.div>
          )}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            {children}
          </motion.div>
        </main>

        <div className="pb-24">
          <CyberFooter />
        </div>
      </div>

      <CyberNotchDock />
    </div>
  );
}
