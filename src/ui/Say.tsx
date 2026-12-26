import { AnimatePresence, motion } from "motion/react";

/** Text that changes in place: the old line leaves, the new one arrives. */
export function Say({ text }: { text: string }) {
  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span key={text} className="line" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} transition={{ duration: 0.16 }}>
        {text}
      </motion.span>
    </AnimatePresence>
  );
}
