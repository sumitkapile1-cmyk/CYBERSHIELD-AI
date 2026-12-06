import { useState } from 'react';

export function TiltCard3D({ children, className = '', maxTilt = 7 }) {
  const [style, setStyle] = useState({
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)',
    glowX: '50%',
    glowY: '50%',
    hovering: false,
  });

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * (maxTilt * 2);
    const rotateX = (0.5 - y) * (maxTilt * 2);
    setStyle({
      transform: `perspective(1000px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015,1.015,1.015)`,
      glowX: `${(x * 100).toFixed(1)}%`,
      glowY: `${(y * 100).toFixed(1)}%`,
      hovering: true,
    });
  };

  const handleLeave = () => {
    setStyle((prev) => ({
      ...prev,
      transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)',
      hovering: false,
    }));
  };

  return (
    <div
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{ transform: style.transform, transition: 'transform 0.18s ease-out' }}
      className={`relative overflow-hidden will-change-transform ${className}`}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: style.hovering ? 1 : 0,
          background: `radial-gradient(280px circle at ${style.glowX} ${style.glowY}, rgba(34, 211, 238, 0.16), transparent 65%)`,
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
