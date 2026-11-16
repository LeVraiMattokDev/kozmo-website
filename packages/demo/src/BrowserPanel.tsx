import { Globe } from "lucide-react";
import type { WorkspaceState } from "./useWorkspace";
import { SurfaceDialog } from "./SurfaceDialog";

export function BrowserPanel({
  s: _s,
  onClose,
}: {
  s: WorkspaceState;
  onClose: () => void;
}) {
  return (
    <SurfaceDialog title="Browser" onClose={onClose}>
      <div className="kd-demo-browser-note">
        <Globe size={32} />
        <h2>Available in the desktop app</h2>
        <p>
          Live browser sessions require the desktop app. This demo plays
          scripted tool activity without opening or reading web pages.
        </p>
      </div>
    </SurfaceDialog>
  );
}
