import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, ShieldCheck, UserCheck, UserPlus } from 'lucide-react';
import { CyberNavbar } from '../components/CyberNavbar';
import { CyberFooter } from '../components/CyberFooter';
import { MatrixRainBg } from '../components/MatrixRainBg';
import { CyberLink, useCyberNavigate } from '../components/CyberTransition';
import { useAuth } from '../hooks/useAuth';

export function AuthPage({ initialMode = 'login' }) {
  const location = useLocation();
  const cyberNavigate = useCyberNavigate();
  const { login, register, user } = useAuth();

  const [isSignup, setIsSignup] = useState(
    initialMode === 'register' || location.pathname === '/register'
  );

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Sign Up state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setIsSignup(location.pathname === '/register');
    setError('');
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      const target = location.state?.from?.pathname || (user.role === 'admin' ? '/admin' : '/dashboard');
      cyberNavigate(target);
    }
  }, [user, cyberNavigate, location.state]);

  const switchView = (toSignup) => {
    setError('');
    setIsSignup(toSignup);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(loginEmail.trim(), loginPassword);
      const target = location.state?.from?.pathname || (loggedUser.role === 'admin' ? '/admin' : '/dashboard');
      cyberNavigate(target);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    if (regPassword.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    setSubmitting(true);
    try {
      await register(regName.trim(), regEmail.trim(), regPassword);
      cyberNavigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#02050d] cyber-grid-bg text-slate-100 flex flex-col relative">
      <MatrixRainBg opacity={0.14} />
      <CyberNavbar />

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10 sm:py-14 relative z-10">
        {error && (
          <div className="w-full max-w-[740px] mb-5 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* CSS-LOGIN-20 3-Panel Vertical Sliding Card (Hacker Cyber Edition) */}
        <div className="cs-login-shell holo-pulse">
          <div className={`cs-login-card ${isSignup ? 'is-signup' : ''}`}>
            {/* Left / Top Navigation Rail */}
            <ul className="cs-card-nav">
              <li>
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/40 grid place-items-center text-cyan-300 shadow-[0_0_18px_rgba(34,211,238,0.25)]">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="cs-active-bar" aria-hidden="true" />
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => switchView(false)}
                  className={`cs-nav-btn ${!isSignup ? 'active' : ''}`}
                >
                  <UserCheck className="w-5 h-5" />
                  <span>Sign In</span>
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => switchView(true)}
                  className={`cs-nav-btn ${isSignup ? 'active' : ''}`}
                >
                  <UserPlus className="w-5 h-5" />
                  <span>Sign Up</span>
                </button>
              </li>
            </ul>

            {/* Center Protruding Hero Panel */}
            <div className="cs-card-hero">
              <div className="cs-card-hero-bg" />
              <div className="cs-card-hero-inner">
                <div className="cs-card-hero-content signin">
                  <span className="text-[10px] font-mono-cyber tracking-[0.2em] uppercase text-cyan-300/90 mb-2">
                    CYBERSHIELD // NODE
                  </span>
                  <h2 className="font-display text-2xl font-bold mb-2 neon-text-gradient">
                    Welcome back
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300/90 mb-4 sm:mb-6 leading-relaxed">
                    Please enter your details to access your threat analytics &amp; history.
                  </p>
                  <CyberLink
                    to="/awareness"
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 border border-cyan-400/30 text-xs text-cyan-100 hover:bg-white/15 transition"
                  >
                    Security Policy &amp; Guides
                  </CyberLink>
                </div>

                <div className="cs-card-hero-content signup">
                  <span className="text-[10px] font-mono-cyber tracking-[0.2em] uppercase text-emerald-300/90 mb-2">
                    INITIALIZE // SHIELD
                  </span>
                  <h2 className="font-display text-2xl font-bold mb-2 neon-text-gradient">
                    Join us today
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300/90 mb-4 sm:mb-6 leading-relaxed">
                    Creating a CYBERSHIELD AI account is quick, encrypted, and free.
                  </p>
                  <CyberLink
                    to="/awareness"
                    className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 border border-emerald-400/30 text-xs text-emerald-100 hover:bg-white/15 transition"
                  >
                    Security Policy &amp; Guides
                  </CyberLink>
                </div>
              </div>
            </div>

            {/* Right Vertical-Sliding Forms Container */}
            <div className="cs-card-form">
              <div className="cs-card-forms">
                <form className="signin" onSubmit={handleLogin}>
                  <div>
                    <p className="text-[10px] font-mono-cyber tracking-widest uppercase text-cyan-400">
                      AUTH // LOGIN
                    </p>
                    <h2 className="font-display text-2xl font-bold text-white mt-0.5">Sign In</h2>
                  </div>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="Email Address"
                    required
                    autoComplete="email"
                  />
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Password"
                    required
                    autoComplete="current-password"
                  />
                  <button type="submit" className="cs-submit-btn" disabled={submitting}>
                    {submitting ? 'VERIFYING...' : 'Sign In'}
                  </button>
                </form>

                <form className="signup" onSubmit={handleRegister}>
                  <div>
                    <p className="text-[10px] font-mono-cyber tracking-widest uppercase text-emerald-400">
                      AUTH // REGISTER
                    </p>
                    <h2 className="font-display text-2xl font-bold text-white mt-0.5">Sign Up</h2>
                  </div>
                  <input
                    type="text"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="Full Name"
                    required
                    minLength={2}
                    autoComplete="name"
                  />
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="Email Address"
                    required
                    autoComplete="email"
                  />
                  <input
                    type="password"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="Password (min 8 chars)"
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                  <button type="submit" className="cs-submit-btn" disabled={submitting}>
                    {submitting ? 'CREATING...' : 'Sign Up'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </main>

      <CyberFooter />
    </div>
  );
}
