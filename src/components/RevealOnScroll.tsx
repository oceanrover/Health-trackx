import React from 'react';
import { motion } from 'motion/react';

interface RevealOnScrollProps {
  children: React.ReactNode;
  delayMs?: number;
  className?: string;
}

export function RevealOnScroll({
  children,
  delayMs = 0,
  className = '',
}: RevealOnScrollProps) {
  const delaySec = Math.max(0, Math.min(0.45, delayMs / 1000));
  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.975 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{
        type: 'spring',
        stiffness: 340,
        damping: 30,
        mass: 0.72,
        delay: delaySec,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

