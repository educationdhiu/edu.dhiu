import { animate, useInView, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';

interface AnimatedCounterProps {
  value: string;
  className?: string;
}

/**
 * Animates numeric values (preserving leading zero padding or trailing "+" / "%")
 * once when entering the viewport, while displaying non-numeric labels cleanly.
 */
export function AnimatedCounter({ value, className = '' }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const prefersReducedMotion = useReducedMotion();

  const match = value.trim().match(/^(\D*)(\d+)(.*)$/);
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (!match || !inView || prefersReducedMotion) {
      setDisplay(value);
      return;
    }

    const prefix = match[1];
    const numStr = match[2];
    const suffix = match[3];
    const target = Number.parseInt(numStr, 10);
    const padLength = numStr.startsWith('0') && numStr.length > 1 ? numStr.length : 0;

    if (Number.isNaN(target) || target === 0) {
      setDisplay(value);
      return;
    }

    const controls = animate(0, target, {
      duration: 0.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate(latest) {
        const rounded = Math.round(latest);
        const formatted = padLength > 0 ? String(rounded).padStart(padLength, '0') : String(rounded);
        setDisplay(`${prefix}${formatted}${suffix}`);
      },
    });

    return () => controls.stop();
  }, [value, inView, prefersReducedMotion, match]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}
