import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

const TransitionContext = createContext(() => {});

export function useCyberNavigate() {
  return useContext(TransitionContext);
}

export function CyberLink({ to, onClick, children, ...rest }) {
  const transitionTo = useCyberNavigate();
  const location = useLocation();

  const handleClick = (e) => {
    if (onClick) onClick(e);
    if (e.defaultPrevented) return;
    if (typeof to === 'string' && to === location.pathname) return;
    e.preventDefault();
    transitionTo(to);
  };

  return (
    <Link to={to} onClick={handleClick} {...rest}>
      {children}
    </Link>
  );
}

export function CyberTransitionProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [transition, setTransition] = useState(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const transitionTo = useCallback(
    (to) => {
      if (typeof to === 'string' && to === location.pathname) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        navigate(to);
        return;
      }
      setTransition((current) => {
        if (current) return current;
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => {
          setTransition(null);
        }, 1200);
        return { to, phase: 'covering' };
      });
    },
    [location.pathname, navigate]
  );

  const handleAnimationEnd = (e) => {
    if (!transition) return;
    if (e.animationName === 'cyber-bubble-second-move') {
      navigate(transition.to);
      window.scrollTo(0, 0);
      setTransition((prev) => (prev ? { ...prev, phase: 'holding' } : null));
    }
    if (e.animationName === 'cyber-bubble-hold') {
      if (timerRef.current) clearTimeout(timerRef.current);
      setTransition(null);
    }
  };

  return (
    <TransitionContext.Provider value={transitionTo}>
      <div className={transition ? `cyber-bubbles ${transition.phase}` : 'cyber-bubbles'} aria-hidden="true">
        <div className="cyber-bubbles__first" />
        <div className="cyber-bubbles__second" onAnimationEnd={handleAnimationEnd} />
      </div>
      {children}
    </TransitionContext.Provider>
  );
}
