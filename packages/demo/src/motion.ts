"use client";
import { useCallback, useEffect, useRef } from "react";
import { flushSync } from "react-dom";

export const motion = {
  duration: 240,
  fast: 160,
  easing: "cubic-bezier(.22,1,.36,1)",
} as const;
type MotionOptions = {
  agentId?: string;
  direction?: "forward" | "back";
  focus?: () => HTMLElement | null;
};

/** Commit navigation immediately. Animate the live pane without blocking input.
 * Snapshot transitions can stall in background windows and WebKitGTK's software renderer.
 */
export function useWorkspaceMotion() {
  const animation = useRef<Animation | null>(null);
  useEffect(() => () => animation.current?.cancel(), []);
  const transition = useCallback(
    (update: () => void, options: MotionOptions = {}) => {
      animation.current?.cancel();
      flushSync(update);
      const view = document.querySelector<HTMLElement>("[data-motion-view]");
      const target =
        options.focus?.() ?? view?.querySelector<HTMLElement>("h1") ?? view;
      if (target) {
        if (!target.hasAttribute("tabindex"))
          target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }
      const reduced =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        Boolean(view?.closest(".kd-reduced-motion"));
      if (!reduced && view?.animate) {
        animation.current = view.animate(
          [
            {
              opacity: 0.6,
              transform: `translateY(${options.direction === "back" ? -4 : 4}px)`,
            },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: motion.fast, easing: motion.easing },
        );
      }
    },
    [],
  );
  return { transition };
}
