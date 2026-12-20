"use client";

import { motion, type HTMLMotionProps } from "framer-motion";

const EASE_OUT_EXPO: [number, number, number, number] = [0.22, 1, 0.36, 1];

interface TextMaskRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  /** When true, animates immediately on mount instead of waiting for viewport intersection */
  immediate?: boolean;
}

/**
 * Masks text inside an overflow-hidden container and slides it up smoothly.
 */
export function TextMaskReveal({
  children,
  className = "",
  delay = 0,
  duration = 0.75,
  immediate = false,
}: TextMaskRevealProps) {
  if (immediate) {
    return (
      <span className={`inline-block overflow-hidden align-bottom ${className}`}>
        <motion.span
          className="inline-block"
          initial={{ y: "105%", opacity: 0 }}
          animate={{ y: "0%", opacity: 1 }}
          transition={{ duration, delay, ease: EASE_OUT_EXPO }}
        >
          {children}
        </motion.span>
      </span>
    );
  }

  return (
    <span className={`inline-block overflow-hidden align-bottom ${className}`}>
      <motion.span
        className="inline-block"
        initial={{ y: "105%", opacity: 0 }}
        whileInView={{ y: "0%", opacity: 1 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration, delay, ease: EASE_OUT_EXPO }}
      >
        {children}
      </motion.span>
    </span>
  );
}

interface ScrollRevealProps extends HTMLMotionProps<"div"> {
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  yOffset?: number;
  immediate?: boolean;
}

/**
 * Smoothly reveals blocks/cards on scroll (or immediately on mount).
 */
export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  duration = 0.7,
  yOffset = 28,
  immediate = false,
  ...rest
}: ScrollRevealProps) {
  if (immediate) {
    return (
      <motion.div
        className={className}
        initial={{ opacity: 0, y: yOffset }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration, delay, ease: EASE_OUT_EXPO }}
        {...rest}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: yOffset }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration, delay, ease: EASE_OUT_EXPO }}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

/**
 * Cinematic video-like entrance for the hero showcase/media container:
 * combines an expanding clip-path aperture with a subtle scale-down settle.
 */
export function HeroVideoEntrance({
  children,
  className = "",
  delay = 0.25,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{
        opacity: 0,
        scale: 1.06,
        clipPath: "inset(8% 4% 8% 4% round 24px)",
      }}
      animate={{
        opacity: 1,
        scale: 1,
        clipPath: "inset(0% 0% 0% 0% round 24px)",
      }}
      transition={{
        duration: 1.05,
        delay,
        ease: EASE_OUT_EXPO,
      }}
    >
      {children}
    </motion.div>
  );
}
