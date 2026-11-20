"use client";

import { useRef, useState } from "react";
import { X, ZoomIn } from "lucide-react";

type Props = {
  src: string;
  alt: string;
  width: number;
  height: number;
  title: string;
  /** Pixels per CSS pixel; the enlarged view shows the capture at its CSS size. */
  density: number;
  className?: string;
  loading?: "lazy" | "eager";
};

export function ProductScreenshot({
  title,
  density,
  className = "",
  ...image
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(true);
  const backdropPress = useRef(false);
  return (
    <>
      <a
        href={image.src}
        className={`product-screenshot ${className}`}
        aria-label={`Enlarge screenshot: ${title}`}
        onClick={(event) => {
          event.preventDefault();
          setZoomed(true);
          dialog.current?.showModal();
        }}
      >
        <img {...image} alt={image.alt} />
        <span className="screenshot-hint" aria-hidden="true">
          <ZoomIn size={16} /> View larger
        </span>
      </a>
      <dialog
        ref={dialog}
        className="screenshot-dialog"
        aria-label={title}
        onPointerDown={(event) => {
          backdropPress.current = event.target === event.currentTarget;
        }}
        onPointerUp={(event) => {
          if (backdropPress.current && event.target === event.currentTarget)
            dialog.current?.close();
        }}
      >
        <div className="screenshot-dialog-header">
          <strong>{title}</strong>
          <button type="button" onClick={() => setZoomed(!zoomed)}>
            {zoomed ? "Fit image" : "Zoom in"}
          </button>
          <button
            type="button"
            aria-label="Close screenshot"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>
        <div
          className="screenshot-zoom-scroll"
          tabIndex={0}
          aria-label="Screenshot. Scroll to explore the enlarged image."
        >
          <img
            {...image}
            alt={image.alt}
            loading="lazy"
            style={{
              width: zoomed ? image.width / density : "100%",
              minWidth: "100%",
              maxWidth: "none",
              height: "auto",
            }}
          />
        </div>
      </dialog>
    </>
  );
}
