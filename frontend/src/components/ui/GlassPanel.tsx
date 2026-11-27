import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  delay?: number;
}

/**
 * Futuristic HUD GlassPanel with subtle corner accents and reduced-motion support.
 */
export function GlassPanel({
  children,
  className = '',
  interactive = false,
  delay = 0,
}: GlassPanelProps) {
  const shouldReduce = useReducedMotion();

  return (
    <motion.div
      initial={shouldReduce ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay, ease: 'easeOut' }}
      className={`hud-panel relative rounded-xl transition-all duration-200 ${
        interactive ? 'hud-panel-hover' : ''
      } ${className}`}
    >
      <span className="pointer-events-none absolute left-0 top-0 h-2.5 w-2.5 rounded-tl-xl border-l border-t border-[#00D4FF]/40" />
      <span className="pointer-events-none absolute right-0 top-0 h-2.5 w-2.5 rounded-tr-xl border-r border-t border-[#00D4FF]/40" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 rounded-bl-xl border-b border-l border-[#00D4FF]/25" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 rounded-br-xl border-b border-r border-[#00D4FF]/25" />
      {children}
    </motion.div>
  );
}
