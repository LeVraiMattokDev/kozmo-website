"use client";
import { useCallback, useEffect, useRef } from "react";
import { flushSync } from "react-dom";
import { isNativeDesktop } from "./native";

export const motion = {
  duration: 340,
  fast: 180,
  easing: "cubic-bezier(.22,1,.36,1)",
} as const;
type TransitionHandle = {
  skipTransition(): void;
  finished: Promise<void>;
  ready: Promise<void>;
};
type MotionOptions = {
  agentId?: string;
  direction?: "forward" | "back";
  focus?: () => HTMLElement | null;
};

/** Event-handler navigation only. Updates commit synchronously inside the snapshot callback. */
export function useWorkspaceMotion() {
  const generation = useRef(0);
  const active = useRef<TransitionHandle | null>(null);
  const animations = useRef<Animation[]>([]);
  const reset = useRef<() => void>(() => {});
  useEffect(
    () => () => {
      generation.current++;
      active.current?.skipTransition();
      animations.current.forEach((animation) => animation.cancel());
      reset.current();
    },
    [],
  );

  const transition = useCallback(
    (update: () => void, options: MotionOptions = {}) => {
      const current = ++generation.current;
      active.current?.skipTransition();
      animations.current.forEach((animation) => animation.cancel());
      animations.current = [];
      reset.current();
      const root = document.documentElement;
      const changed: Array<[HTMLElement, string]> = [];
      const nameElements = () => {
        const identities = [
          ...document.querySelectorAll<HTMLElement>("[data-motion-agent]"),
        ];
        const identity = identities.find(
          (element) => element.dataset.motionAgent === options.agentId,
        );
        for (const part of ["avatar", "name"]) {
          const element = identity?.querySelector<HTMLElement>(
            `[data-motion-part="${part}"]`,
          );
          if (element) {
            if (!changed.some(([item]) => item === element))
              changed.push([element, element.style.viewTransitionName]);
            element.style.viewTransitionName = `kozmo-agent-${part}`;
          }
        }
        const panel = identity?.closest<HTMLElement>("[data-motion-panel]");
        if (panel) {
          if (!changed.some(([item]) => item === panel))
            changed.push([panel, panel.style.viewTransitionName]);
          panel.style.viewTransitionName = "kozmo-agent-panel";
        }
        const view = document.querySelector<HTMLElement>("[data-motion-view]");
        if (view) {
          if (!changed.some(([item]) => item === view))
            changed.push([view, view.style.viewTransitionName]);
          view.style.viewTransitionName = "kozmo-view";
        }
      };
      let cleaned = false;
      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        changed.forEach(([element, value]) => {
          element.style.viewTransitionName = value;
        });
        if (current === generation.current) delete root.dataset.kozmoMotion;
      };
      reset.current = cleanup;
      const focus = () => {
        if (current !== generation.current) return;
        const target =
          options.focus?.() ??
          document.querySelector<HTMLElement>("[data-motion-view] h1") ??
          document.querySelector<HTMLElement>("[data-motion-view]");
        if (target) {
          if (!target.hasAttribute("tabindex"))
            target.setAttribute("tabindex", "-1");
          target.focus({ preventScroll: true });
        }
      };
      const commit = () => {
        if (current !== generation.current) return;
        flushSync(update);
        nameElements();
        focus();
      };
      const reduced =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        Boolean(document.querySelector(".kd-reduced-motion"));
      const doc = document as Document & {
        startViewTransition?: (callback: () => void) => TransitionHandle;
      };
      // WebKitGTK 2.54 can abort in FrameRenderer::graphicsLayerFactory when
      // snapshot transitions run with its software renderer. Use the existing
      // element animation in the Linux shell, including when the API is present.
      const nativeLinux =
        isNativeDesktop() && /Linux/.test(navigator.userAgent);
      if (
        !reduced &&
        !nativeLinux &&
        !window.matchMedia("(pointer: coarse)").matches &&
        doc.startViewTransition
      ) {
        root.dataset.kozmoMotion = options.direction ?? "forward";
        nameElements();
        const handle = doc.startViewTransition(commit);
        active.current = handle;
        void handle.ready.catch(() => {});
        void handle.finished
          .catch(() => {})
          .then(() => {
            cleanup();
            if (current === generation.current) active.current = null;
          });
      } else {
        commit();
        cleanup();
        const view = document.querySelector<HTMLElement>("[data-motion-view]");
        if (!reduced && view?.animate) {
          animations.current.push(
            view.animate(
              [
                {
                  opacity: 0.4,
                  transform: `translateY(${options.direction === "back" ? -6 : 6}px)`,
                },
                { opacity: 1, transform: "translateY(0)" },
              ],
              { duration: motion.fast, easing: motion.easing },
            ),
          );
        }
      }
    },
    [],
  );
  return { transition };
}
