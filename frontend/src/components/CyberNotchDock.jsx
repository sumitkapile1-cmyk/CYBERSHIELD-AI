import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Bot, LayoutDashboard, Link2, MessageSquareWarning, ShieldAlert } from 'lucide-react';
import { useCyberNavigate } from './CyberTransition';

const DOCK_TABS = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/scam-detector', label: 'Scam AI', icon: MessageSquareWarning },
  { path: '/url-scanner', label: 'URL Scan', icon: Link2 },
  { path: '/phishing-detector', label: 'Phishing', icon: ShieldAlert },
  { path: '/assistant', label: 'AI Chat', icon: Bot },
];

export function CyberNotchDock() {
  const location = useLocation();
  const navigate = useCyberNavigate();
  const barRef = useRef(null);
  const bubbleRef = useRef(null);

  const routeIdx = DOCK_TABS.findIndex((t) => t.path === location.pathname);
  const [activeIdx, setActiveIdx] = useState(routeIdx >= 0 ? routeIdx : 0);
  const [dragLeftPx, setDragLeftPx] = useState(null);
  const dragState = useRef({ active: false, startX: 0, initialLeft: 0 });

  useEffect(() => {
    if (routeIdx >= 0) {
      setActiveIdx(routeIdx);
    }
  }, [routeIdx]);

  const handleSelect = (idx) => {
    setActiveIdx(idx);
    setDragLeftPx(null);
    navigate(DOCK_TABS[idx].path);
  };

  const onPointerDown = (e) => {
    if (!barRef.current) return;
    const w = barRef.current.offsetWidth / DOCK_TABS.length;
    dragState.current = {
      active: true,
      startX: e.clientX,
      initialLeft: activeIdx * w,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  useEffect(() => {
    const onPointerMove = (e) => {
      if (!dragState.current.active || !barRef.current) return;
      const barWidth = barRef.current.offsetWidth;
      const slotWidth = barWidth / DOCK_TABS.length;
      const nextX = Math.max(0, Math.min(barWidth - slotWidth, dragState.current.initialLeft + e.clientX - dragState.current.startX));
      setDragLeftPx(nextX);
      const hoverIdx = Math.max(0, Math.min(DOCK_TABS.length - 1, Math.round(nextX / slotWidth)));
      setActiveIdx(hoverIdx);
    };

    const onPointerUp = () => {
      if (!dragState.current.active || !barRef.current) return;
      dragState.current.active = false;
      const slotWidth = barRef.current.offsetWidth / DOCK_TABS.length;
      const finalIdx =
        dragLeftPx !== null
          ? Math.max(0, Math.min(DOCK_TABS.length - 1, Math.round(dragLeftPx / slotWidth)))
          : activeIdx;
      setDragLeftPx(null);
      handleSelect(finalIdx);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
    };
  });

  const ActiveIcon = DOCK_TABS[activeIdx]?.icon || LayoutDashboard;

  return (
    <div className="fixed bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[440px] z-30 pt-5 pointer-events-none">
      <nav ref={barRef} className="cyber-notch-navbar pointer-events-auto" aria-label="Quick cyber tool dock">
        <div
          className="cyber-nav-slider"
          style={{
            left: dragLeftPx !== null ? `${dragLeftPx}px` : `${activeIdx * 20}%`,
            transition: dragLeftPx !== null ? 'none' : 'left 0.48s cubic-bezier(0.22, 1.5, 0.4, 1)',
          }}
        >
          <svg className="cyber-notch" viewBox="0 0 92 34" preserveAspectRatio="none" aria-hidden="true">
            <path className="cyber-notch-fill" d="M 0 0 C 22 0, 24 34, 46 34 C 68 34, 70 0, 92 0 Z" />
            <path
              d="M 0 0 C 22 0, 24 34, 46 34 C 68 34, 70 0, 92 0"
              fill="none"
              stroke="rgba(34, 211, 238, 0.35)"
              strokeWidth="1.2"
            />
          </svg>
          <div
            ref={bubbleRef}
            className={`cyber-bubble ${dragLeftPx !== null ? 'dragging' : ''}`}
            onPointerDown={onPointerDown}
            title="Drag or tap tabs to switch cyber modules"
          >
            <ActiveIcon className="w-6 h-6 text-slate-950 stroke-[2.3]" />
          </div>
        </div>

        <div className="z-[5] flex w-full h-[52px]">
          {DOCK_TABS.map((tab, idx) => {
            const Icon = tab.icon;
            const isActive = idx === activeIdx;
            return (
              <button
                key={tab.path}
                type="button"
                onClick={() => handleSelect(idx)}
                data-tooltip={tab.label}
                aria-label={tab.label}
                className={`cyber-tab-btn ${isActive ? 'active' : ''}`}
              >
                <Icon className="w-5 h-5 transition-all duration-200" />
              </button>
            );
          })}
        </div>

        <div className="w-24 h-1 rounded-full bg-cyan-400/25 mx-auto" />
      </nav>
    </div>
  );
}
