import type { Metadata } from "next";
import { WorkspaceDemo } from "@/components/workspace/WorkspaceDemo";

export const metadata: Metadata = { title: "Workspace template — demo" };

/** The workspace template inside a stand-in for the app shell, with no login needed. */
export default function WorkspaceDemoPage(): React.JSX.Element {
  return (
    <div className="app-shell-height flex flex-col overflow-hidden bg-background">
      <div className="flex h-(--app-header-height) shrink-0 items-center bg-surface px-4 text-helper text-text-secondary lg:px-6">
        Workspace template demo. The content is made up.
      </div>
      <main className="app-main-content flex min-h-0 flex-1 flex-col gap-4 p-4 lg:p-6">
        <WorkspaceDemo />
      </main>
    </div>
  );
}
