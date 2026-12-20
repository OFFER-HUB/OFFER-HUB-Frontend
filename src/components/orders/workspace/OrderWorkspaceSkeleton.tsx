import { Card } from "@/components/ui/Card";
import { WorkspaceLayout } from "@/components/workspace";
import { cn } from "@/lib/cn";

function Line({ className }: { className: string }): React.JSX.Element {
  return <div className={cn("h-4 rounded-full bg-background shadow-inset", className)} />;
}

function Block({ lines = 2 }: { lines?: number }): React.JSX.Element {
  return (
    <Card className="space-y-3">
      <Line className="w-1/3" />
      {Array.from({ length: lines }, (_, i) => (
        <Line key={i} className="w-full" />
      ))}
    </Card>
  );
}

export function OrderWorkspaceSkeleton(): React.JSX.Element {
  return (
    <div role="status" className="motion-safe:animate-pulse">
      <span className="sr-only">Loading order…</span>
      <div aria-hidden="true">
        <WorkspaceLayout
          header={
            <div className="space-y-3 pt-11">
              <Line className="h-7 w-2/3" />
              <Line className="w-1/3" />
            </div>
          }
          actionBanner={<Block lines={1} />}
          main={<Block lines={5} />}
          aside={
            <div className="space-y-6">
              <Block />
              <Block />
            </div>
          }
        />
      </div>
    </div>
  );
}
