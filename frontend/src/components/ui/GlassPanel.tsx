import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface GlassPanelProps {
  children: React.ReactNode;
  className?: string;
  interactive?: boolean;
  delay?: number;
}

/**
 * Minimalist dark elevated panel with subtle ember corner highlights.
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
      <span className="pointer-events-none absolute left-0 top-0 h-2.5 w-2.5 rounded-tl-xl border-l border-t border-[#C96A3A]/35" />
      <span className="pointer-events-none absolute right-0 top-0 h-2.5 w-2.5 rounded-tr-xl border-r border-t border-[#C96A3A]/35" />
      <span className="pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 rounded-bl-xl border-b border-l border-[#C96A3A]/20" />
      <span className="pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 rounded-br-xl border-b border-r border-[#C96A3A]/20" />
      {children}
    </motion.div>
  );
}
