import React, { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

// Fade + slide + soft blur between pages. Disabled for reduced-motion users.
export default function PageTransition({ title, children }) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (title) document.title = title;
  }, [title]);

  if (reduce) return <div className="page">{children}</div>;

  return (
    <motion.div
      className="page"
      initial={{ opacity: 0, y: 28, filter: 'blur(6px)' }}
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -18, filter: 'blur(4px)' }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
