import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

// Thin teal loading bar that sweeps across the top on every page change.
export default function RouteProgress() {
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(0);
  const [first, setFirst] = useState(true);

  useEffect(() => {
    if (first) {
      setFirst(false);
      return undefined;
    }
    setTick((t) => t + 1);
    const id = setTimeout(() => setTick(0), 700);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  if (reduce) return null;

  return (
    <AnimatePresence>
      {tick > 0 && (
        <motion.div
          key={pathname}
          className="route-progress"
          aria-hidden="true"
          initial={{ scaleX: 0, opacity: 1 }}
          animate={{ scaleX: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        />
      )}
    </AnimatePresence>
  );
}
