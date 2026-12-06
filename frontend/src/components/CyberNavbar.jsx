import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, ShieldCheck, Terminal, X, LogOut } from 'lucide-react';
import { CyberLink, useCyberNavigate } from './CyberTransition';
import { useAuth } from '../hooks/useAuth';

export function CyberNavbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useCyberNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const links = [
    { to: '/', label: 'Home' },
    { to: '/scam-detector', label: 'Scam AI' },
    { to: '/url-scanner', label: 'URL Scanner' },
    { to: '/phishing-detector', label: 'Phishing' },
    { to: '/password-checker', label: 'Passwords' },
    { to: '/awareness', label: 'Awareness' },
    { to: '/quiz', label: 'Quiz' },
  ];

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50 border-b border-cyan-500/15 bg-[#030712]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <CyberLink to="/" className="flex items-center gap-2.5 group">
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500/25 to-violet-600/25 border border-cyan-400/40 grid place-items-center text-cyan-300 group-hover:shadow-[0_0_20px_rgba(34,211,238,0.4)] transition">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <span className="font-display font-bold text-base tracking-wide text-white">
              CYBERSHIELD <span className="text-cyan-400">AI</span>
            </span>
            <span className="hidden sm:block text-[10px] font-mono-cyber text-cyan-400/70 tracking-widest uppercase">
              Threat Defense Grid
            </span>
          </div>
        </CyberLink>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Primary navigation">
          {links.map((item) => {
            const active = location.pathname === item.to;
            return (
              <CyberLink
                key={item.to}
                to={item.to}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                  active
                    ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-400/30'
                    : 'text-slate-300 hover:text-cyan-300 hover:bg-slate-800/50'
                }`}
              >
                {item.label}
              </CyberLink>
            );
          })}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
          {user ? (
            <>
              <CyberLink
                to="/dashboard"
                className="px-3.5 py-2 rounded-xl text-xs font-mono-cyber font-semibold bg-cyan-500/15 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/25 transition"
              >
                DASHBOARD
              </CyberLink>
              {user.role === 'admin' && (
                <CyberLink
                  to="/admin"
                  className="px-3 py-2 rounded-xl text-xs font-mono-cyber font-semibold bg-violet-500/15 border border-violet-400/40 text-violet-200 hover:bg-violet-500/25 transition flex items-center gap-1.5"
                >
                  <Terminal className="w-3.5 h-3.5" />
                  ADMIN
                </CyberLink>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl border border-slate-700/70 text-slate-300 hover:text-rose-300 hover:border-rose-500/40 transition cursor-pointer"
                title="Logout"
                aria-label="Logout"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <CyberLink
                to="/login"
                className="px-3.5 py-2 rounded-xl text-sm font-medium text-slate-200 hover:text-cyan-300 transition"
              >
                Sign In
              </CyberLink>
              <CyberLink
                to="/register"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-gradient-to-r from-cyan-500 to-violet-600 text-slate-950 hover:shadow-[0_0_24px_rgba(34,211,238,0.4)] transition"
              >
                Get Protected
              </CyberLink>
            </>
          )}
        </div>

        <button
          type="button"
          className="lg:hidden p-2 rounded-xl border border-cyan-500/25 text-cyan-300"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="lg:hidden border-t border-cyan-500/15 bg-[#050a16] px-4 py-4 space-y-2">
          {links.map((item) => (
            <CyberLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm text-slate-200 hover:bg-cyan-500/10 hover:text-cyan-300"
            >
              {item.label}
            </CyberLink>
          ))}
          <div className="pt-2 border-t border-slate-800 flex flex-wrap gap-2">
            {user ? (
              <>
                <CyberLink
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl bg-cyan-500/20 text-cyan-200 text-sm font-semibold"
                >
                  Dashboard
                </CyberLink>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="px-4 py-2 rounded-xl border border-rose-500/40 text-rose-300 text-sm"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <CyberLink
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl border border-cyan-500/30 text-cyan-200 text-sm"
                >
                  Sign In
                </CyberLink>
                <CyberLink
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-sm"
                >
                  Register
                </CyberLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
