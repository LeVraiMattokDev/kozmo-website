"use client";
import dynamic from "next/dynamic";
const Workspace = dynamic(
  () => import("@kozmo/demo").then((m) => m.Workspace),
  {
    ssr: false,
    loading: () => (
      <div className="workspace-loading" role="status">
        <span className="loading-orbit" aria-hidden="true" />
        Opening your workspace…
      </div>
    ),
  },
);
export default function WorkspacePreview({ full = false }: { full?: boolean }) {
  return <Workspace embedded={!full} />;
}
