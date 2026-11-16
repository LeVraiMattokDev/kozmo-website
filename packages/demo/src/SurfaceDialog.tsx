import { useId, useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";

/** Native modality and guarded cancellation; caller decides whether a draft can close. */
export function SurfaceDialog({
  title,
  onClose,
  children,
  wide = false,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  const pressed = useRef(false);
  useLayoutEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    ref.current?.showModal();
    const dialog = ref.current;
    return () => {
      dialog?.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="kd-overlay kd-modal-host kd-interaction-dialog"
      aria-labelledby={heading}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onPointerDown={(event) => {
        pressed.current = event.target === event.currentTarget;
      }}
      onPointerUp={(event) => {
        if (pressed.current && event.target === event.currentTarget) onClose();
        pressed.current = false;
      }}
    >
      <div className={`kd-dialog ${wide ? "wide" : ""}`}>
        <div className="kd-dialog-head">
          <h2 id={heading}>{title}</h2>
          <button
            type="button"
            className="kd-icon-btn"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function DiscardDialog({
  onKeep,
  onDiscard,
}: {
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <SurfaceDialog title="Discard unsaved changes?" onClose={onKeep}>
      <p>Your changes haven't been saved.</p>
      <div className="kd-dialog-actions">
        <button type="button" className="kd-button" autoFocus onClick={onKeep}>
          Keep editing
        </button>
        <button type="button" className="kd-button danger" onClick={onDiscard}>
          Discard changes
        </button>
      </div>
    </SurfaceDialog>
  );
}
