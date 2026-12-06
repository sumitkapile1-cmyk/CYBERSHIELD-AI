import { useEffect, useRef } from 'react';

export function MatrixRainBg({ opacity = 0.14 }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const chars = '01ABCDEF97$#@*';
    const fontSize = 14;
    let columns = 0;
    let drops = [];

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      columns = Math.floor(canvas.width / fontSize);
      drops = Array.from({ length: columns }, () => Math.random() * -40);
    };
    resize();
    window.addEventListener('resize', resize);

    let lastTime = 0;
    let rafId;
    const draw = (time) => {
      rafId = requestAnimationFrame(draw);
      if (time - lastTime < 55) return;
      lastTime = time;

      ctx.fillStyle = 'rgba(2, 5, 13, 0.12)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${fontSize}px "JetBrains Mono", monospace`;

      for (let i = 0; i < drops.length; i += 1) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        const isHead = Math.random() > 0.85;
        ctx.fillStyle = isHead ? '#67e8f9' : i % 3 === 0 ? '#8b5cf6' : '#10b981';
        ctx.fillText(ch, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i] += 1;
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{ opacity }}
      className="fixed inset-0 pointer-events-none z-0"
      aria-hidden="true"
    />
  );
}
