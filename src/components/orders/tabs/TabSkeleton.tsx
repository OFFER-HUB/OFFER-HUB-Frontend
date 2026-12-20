import { Card } from "@/components/ui/Card";

export function TabSkeleton({ label }: { label: string }): React.JSX.Element {
  return (
    <Card role="status" className="space-y-4 motion-safe:animate-pulse">
      <span className="sr-only">{label}</span>
      {["w-1/3", "w-full", "w-2/3"].map((width) => (
        <div key={width} aria-hidden="true" className={`h-4 rounded-full bg-background shadow-inset ${width}`} />
      ))}
    </Card>
  );
}
