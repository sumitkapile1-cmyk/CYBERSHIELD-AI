import { motion, useScroll, useSpring } from 'framer-motion';

export function CyberScrollHUD() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX }}
      aria-hidden="true"
      className="fixed top-0 left-0 right-0 h-[2.5px] origin-left z-[100] bg-gradient-to-r from-cyan-400 via-violet-500 to-emerald-400 shadow-[0_0_12px_rgba(34,211,238,0.8)] pointer-events-none"
    />
  );
}
