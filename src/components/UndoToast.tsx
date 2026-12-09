import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useHealth } from '../context/HealthContext';

export function UndoToast() {
  const { undoToast, triggerUndo, dismissUndo } = useHealth();

  return (
    <div className="fixed bottom-24 md:bottom-8 left-1/2 -translate-x-1/2 md:left-auto md:right-8 md:translate-x-0 z-50 pointer-events-none w-[calc(100%-32px)] max-w-[358px] md:w-auto">
      <AnimatePresence>
        {undoToast && (
          <motion.div
            key={undoToast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 16, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.95 }}
            transition={{ duration: 0.24, ease: [0.34, 1.56, 0.64, 1] }}
            className="pointer-events-auto flex items-center justify-between gap-3 rounded-full oneui-dock pl-4 pr-2 py-2"
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="material-symbols-rounded text-[18px] text-[#25C77A] shrink-0"
                style={{ fontVariationSettings: "'FILL' 1" }}
                aria-hidden="true"
              >
                check_circle
              </span>
              <span className="font-body text-[13px] text-[#FAFAFC] truncate">
                {undoToast.message}
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={triggerUndo}
                className="pebble-spring rounded-full bg-[#0381FE] text-white px-3.5 py-1.5 font-label text-[12px] font-semibold hover:bg-[#1A8EFF] focus-visible:outline-2 focus-visible:outline-[#3E91FF]"
              >
                Undo
              </button>
              <button
                type="button"
                onClick={dismissUndo}
                aria-label="Dismiss notification"
                className="pebble-spring w-8 h-8 rounded-full flex items-center justify-center text-[#9898A2] hover:text-[#FAFAFC] hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#0381FE]"
              >
                <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
