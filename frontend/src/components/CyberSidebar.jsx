import { useMemo, useState } from 'react';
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
  MessageSquareWarning,
  PanelLeft,
  Search,
  ShieldAlert,
  ShieldCheck,
  UserRound,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';

export function CyberSidebar({ open, setOpen, alertBadge = 0 }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useCyberNavigate();
  const [filterText, setFilterText] = useState('');

  const navItems = useMemo(() => {
    const items = [
      { to: '/dashboard', label: 'Security Hub', icon: LayoutDashboard, badge: alertBadge > 0 ? alertBadge : null },
      { to: '/scam-detector', label: 'Scam AI', icon: MessageSquareWarning },
      { to: '/url-scanner', label: 'URL Scanner', icon: Link2 },
      { to: '/phishing-detector', label: 'Phishing Check', icon: ShieldAlert },
      { to: '/password-checker', label: 'Password Lab', icon: KeyRound },
      { to: '/assistant', label: 'AI Assistant', icon: Bot },
      { to: '/history', label: 'Scan History', icon: History },
      { divider: true },
      { to: '/awareness', label: 'Awareness', icon: BookOpen },
      { to: '/quiz', label: 'Cyber Quiz', icon: GraduationCap },
      { to: '/profile', label: 'Profile', icon: UserRound },
    ];
    if (user?.role === 'admin') {
      items.push({ to: '/admin', label: 'Admin Console', icon: Terminal });
    }
    return items;
  }, [user, alertBadge]);

  const filteredItems = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return navItems;
    return navItems.filter((item) => !item.divider && item.label.toLowerCase().includes(q));
  }, [navItems, filterText]);

  const initial = (user?.full_name || 'C').charAt(0).toUpperCase();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <aside className={`cyber-sidebar hidden lg:flex ${open ? 'open' : ''}`} aria-label="Workspace sidebar">
      <div className="relative flex items-center min-h-[44px]">
        <CyberLink
          to="/"
          className="w-9 h-9 flex-none grid place-items-center rounded-full bg-cyan-500/15 border border-cyan-400/40 text-cyan-300 font-bold text-sm hover:border-cyan-300 transition"
          title="CYBERSHIELD AI Home"
        >
          {user ? initial : <ShieldCheck className="w-4 h-4" />}
        </CyberLink>
        {open && (
          <div className="ml-3 overflow-hidden">
            <p className="text-xs font-mono-cyber font-bold tracking-wider text-cyan-300 truncate">
              CYBERSHIELD
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {user ? user.full_name : 'Guest Scanner'}
            </p>
          </div>
        )}
        <button
          type="button"
          className="absolute top-0 right-0 grid place-items-center w-11 h-11 rounded-xl text-slate-400 hover:bg-cyan-500/15 hover:text-cyan-300 transition cursor-pointer"
          onClick={() => setOpen(!open)}
          aria-label={open ? 'Collapse sidebar' : 'Expand sidebar'}
          aria-expanded={open}
        >
          <PanelLeft className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Filter Search */}
      <div className="relative h-11 flex-none text-slate-400">
        <Search className="w-5 h-5 absolute top-3 left-3 pointer-events-none text-cyan-400/70" />
        <input
          type="text"
          value={filterText}
          onChange={(e) => {
            setFilterText(e.target.value);
            if (!open) setOpen(true);
          }}
          placeholder="Filter modules..."
          aria-label="Filter modules"
          className={`w-full h-full pl-11 pr-3 rounded-xl bg-slate-900/90 border border-cyan-500/15 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-400/50 transition-opacity duration-200 ${
            open ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      </div>

      {/* Navigation Links */}
      <nav className="cyber-sidebar-nav" aria-label="Main navigation">
        {filteredItems.map((item, idx) => {
          if (item.divider) {
            return <hr key={`div-${idx}`} className="w-full h-px my-2 border-0 bg-cyan-500/15" />;
          }
          const Icon = item.icon;
          const isActive = location.pathname === item.to;
          return (
            <CyberLink
              key={item.to}
              to={item.to}
              className={`cyber-nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon className="cyber-nav-icon" />
              <span className="cyber-nav-label">{item.label}</span>
              {item.badge != null && (
                <span className="cyber-sidebar-badge">{item.badge}</span>
              )}
            </CyberLink>
          );
        })}
      </nav>

      {/* Bottom Action Buttons (morphing vertical -> horizontal like template) */}
      <div className="cyber-sidebar-actions">
        <button
          type="button"
          className="cyber-sidebar-action"
          title="Awareness Center"
          aria-label="Awareness Center"
          onClick={() => navigate('/awareness')}
        >
          <BookOpen className="w-5 h-5" />
        </button>
        <button
          type="button"
          className="cyber-sidebar-action"
          title="Profile"
          aria-label="Profile"
          onClick={() => navigate(user ? '/profile' : '/login')}
        >
          <UserRound className="w-5 h-5" />
        </button>
        {user ? (
          <button
            type="button"
            className="cyber-sidebar-action hover:!border-rose-500/50 hover:!text-rose-300 hover:!bg-rose-500/15"
            title="Sign Out"
            aria-label="Sign Out"
            onClick={handleLogout}
          >
            <LogOut className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            className="cyber-sidebar-action"
            title="Sign In"
            aria-label="Sign In"
            onClick={() => navigate('/login')}
          >
            <ShieldCheck className="w-5 h-5" />
          </button>
        )}
      </div>
    </aside>
  );
}
