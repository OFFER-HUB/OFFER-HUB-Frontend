import { Card } from "@/components/ui/Card";

/** The cards of the form while what it edits loads. */
export function ScopeFormSkeleton({ label }: { label: string }): React.JSX.Element {
  return (
    <div role="status" className="grid gap-3 motion-safe:animate-pulse lg:grid-cols-12 lg:gap-6">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true" className="space-y-3 lg:col-span-8 lg:space-y-6">
        {[3, 4, 2, 1].map((lines, section) => (
          <Card key={section} className="space-y-4">
            <div className="h-5 w-1/3 rounded-full bg-background shadow-inset" />
            {Array.from({ length: lines }, (_, i) => (
              <div key={i} className="h-11 rounded-xl bg-background shadow-inset" />
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}
