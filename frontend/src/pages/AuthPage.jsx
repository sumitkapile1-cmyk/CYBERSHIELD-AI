import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ShieldCheck } from 'lucide-react';
import { CyberNavbar } from '../components/CyberNavbar';
import { CyberFooter } from '../components/CyberFooter';
import { MatrixRainBg } from '../components/MatrixRainBg';
import { useAuth } from '../hooks/useAuth';

export function AuthPage({ initialMode = 'login' }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { login, register, user } = useAuth();

  const [isRegister, setIsRegister] = useState(
    initialMode === 'register' || location.pathname === '/register'
  );

  // Login form state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register form state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setIsRegister(location.pathname === '/register');
    setError('');
  }, [location.pathname]);

  useEffect(() => {
    if (user) {
      const target = location.state?.from?.pathname || (user.role === 'admin' ? '/admin' : '/dashboard');
      navigate(target, { replace: true });
    }
  }, [user, navigate, location.state]);

  const switchMode = (toRegister) => {
    setError('');
    setIsRegister(toRegister);
    navigate(toRegister ? '/register' : '/login', { replace: true });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedUser = await login(loginEmail.trim(), loginPassword);
      const target = location.state?.from?.pathname || (loggedUser.role === 'admin' ? '/admin' : '/dashboard');
      navigate(target, { replace: true });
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
      navigate('/dashboard', { replace: true });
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

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-12 relative z-10">
        {error && (
          <div className="w-full max-w-[820px] mb-4 p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-200 text-sm flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Diagonal Curtain Sliding Auth Card (Adapted to Hacker Theme) */}
        <div className="cyber-border-shell holo-pulse">
          <div className={`cyber-auth-card ${isRegister ? 'active' : ''}`} id="authCard">
            <div className="cyber-curved-shape" aria-hidden="true" />
            <div className="cyber-curved-shape2" aria-hidden="true" />

            {/* LOGIN FORM */}
            <section className="cyber-form-box login" aria-label="Sign in">
              <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono-cyber mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>SECURE AUTH // LOGIN</span>
              </div>
              <h1 className="font-display text-3xl font-bold text-white mb-3">Sign In</h1>
              <form onSubmit={handleLogin}>
                <div className="cyber-input-box">
                  <input
                    type="email"
                    id="loginEmail"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder=" "
                    required
                    autoComplete="email"
                  />
                  <label htmlFor="loginEmail">Email Address</label>
                </div>
                <div className="cyber-input-box">
                  <input
                    type="password"
                    id="loginPassword"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder=" "
                    required
                    autoComplete="current-password"
                  />
                  <label htmlFor="loginPassword">Password</label>
                </div>
                <button type="submit" className="cyber-btn-submit" disabled={submitting}>
                  {submitting ? 'VERIFYING...' : 'SIGN IN'}
                </button>
                <p className="mt-4 text-center text-xs text-slate-400">
                  Don&apos;t have an account?
                  <button
                    type="button"
                    onClick={() => switchMode(true)}
                    className="ml-1.5 font-bold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                  >
                    Sign Up
                  </button>
                </p>
              </form>
            </section>

            {/* LOGIN SIDE PANEL */}
            <aside className="cyber-info-content login" aria-hidden={isRegister}>
              <span className="text-[11px] font-mono-cyber tracking-widest text-cyan-400/80 mb-2">
                NODE // ACCESS
              </span>
              <h2 className="font-display text-4xl font-bold leading-tight neon-text-gradient mb-3">
                Welcome<br />
                <em className="italic font-semibold">Back!</em>
              </h2>
              <p className="text-xs leading-relaxed text-slate-300 max-w-[220px]">
                Sign in to access your threat analytics, scan history, and AI cybersecurity advisor.
              </p>
            </aside>

            {/* REGISTER FORM */}
            <section className="cyber-form-box register" aria-label="Create account">
              <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono-cyber mb-1">
                <ShieldCheck className="w-4 h-4" />
                <span>CREATE NODE // REGISTER</span>
              </div>
              <h1 className="font-display text-3xl font-bold text-white mb-2">Register</h1>
              <form onSubmit={handleRegister}>
                <div className="cyber-input-box">
                  <input
                    type="text"
                    id="regName"
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder=" "
                    required
                    minLength={2}
                    autoComplete="name"
                  />
                  <label htmlFor="regName">Full Name</label>
                </div>
                <div className="cyber-input-box">
                  <input
                    type="email"
                    id="regEmail"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder=" "
                    required
                    autoComplete="email"
                  />
                  <label htmlFor="regEmail">Email Address</label>
                </div>
                <div className="cyber-input-box">
                  <input
                    type="password"
                    id="regPassword"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder=" "
                    required
                    minLength={8}
                    autoComplete="new-password"
                  />
                  <label htmlFor="regPassword">Password (min 8 chars)</label>
                </div>
                <button type="submit" className="cyber-btn-submit" disabled={submitting}>
                  {submitting ? 'PROVISIONING...' : 'CREATE ACCOUNT'}
                </button>
                <p className="mt-4 text-center text-xs text-slate-400">
                  Already have an account?
                  <button
                    type="button"
                    onClick={() => switchMode(false)}
                    className="ml-1.5 font-bold text-emerald-400 hover:text-emerald-300 cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
              </form>
            </section>

            {/* REGISTER SIDE PANEL */}
            <aside className="cyber-info-content register" aria-hidden={!isRegister}>
              <span className="text-[11px] font-mono-cyber tracking-widest text-emerald-400/80 mb-2">
                INIT // SHIELD
              </span>
              <h2 className="font-display text-4xl font-bold leading-tight neon-text-gradient mb-3">
                <em className="italic font-semibold">Welcome!</em>
              </h2>
              <p className="text-xs leading-relaxed text-slate-300 max-w-[220px]">
                Initialize your CYBERSHIELD AI account in seconds. Passwords are encrypted with bcrypt.
              </p>
            </aside>
          </div>
        </div>
      </main>

      <CyberFooter />
    </div>
  );
}
