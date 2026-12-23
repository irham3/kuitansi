import { AnimatePresence, motion } from "motion/react";

/** One line of text that changes in place and is read out when it does. */
export function Swap({ text }: { text: string }) {
  return (
    <div className="swap" aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.p
          key={text}
          initial={{ y: 14 }}
          animate={{ y: 0 }}
          exit={{ y: -10, visibility: "hidden", transition: { duration: 0 } }}
          transition={{ type: "spring", stiffness: 420, damping: 30 }}
        >
          {text}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
