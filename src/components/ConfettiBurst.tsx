import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHealth } from '../hooks/useHealth';

interface ConfettiPiece {
  id: number;
  x: number;
  color: string;
  rotate: number;
  delay: number;
  size: number;
}

const COLORS = ['#0381FE', '#25C77A', '#32B5F9', '#8B7CFF', '#FF7A45', '#FACC15'];

export function ConfettiBurst() {
  const { confettiBurstId, settings } = useHealth();
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (confettiBurstId === 0 || settings.reduceMotion) {
      setPieces([]);
      return undefined;
    }
    const generated: ConfettiPiece[] = Array.from({ length: 28 }, (_, i) => ({
      id: confettiBurstId * 100 + i,
      x: 10 + ((i * 31) % 80),
      color: COLORS[i % COLORS.length],
      rotate: ((i * 57) % 360) - 180,
      delay: (i % 7) * 0.04,
      size: 6 + (i % 5),
    }));
    setPieces(generated);

    const timer = window.setTimeout(() => {
      setPieces([]);
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [confettiBurstId, settings.reduceMotion]);

  if (pieces.length === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[70] pointer-events-none overflow-hidden"
    >
      <AnimatePresence>
        {pieces.map((p) => (
          <motion.span
            key={p.id}
            initial={{ y: -20, x: `${p.x}vw`, opacity: 1, rotate: 0, scale: 0.7 }}
            animate={{
              y: '92vh',
              opacity: [1, 1, 0],
              rotate: p.rotate + 320,
              scale: 1,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 1.9,
              delay: p.delay,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="absolute top-0 rounded-sm"
            style={{
              width: p.size,
              height: p.size * 1.4,
              backgroundColor: p.color,
            }}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
