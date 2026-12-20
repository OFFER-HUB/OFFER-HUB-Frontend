import { useId, type ReactNode } from "react";
import { Card } from "@/components/ui/Card";

export interface AsideCardProps {
  title?: string;
  children: ReactNode;
}

/** A card of the side panel: money, deadline, person, links. */
export function AsideCard({ title, children }: AsideCardProps): React.JSX.Element {
  const titleId = useId();

  return (
    <Card as={title ? "section" : "div"} aria-labelledby={title ? titleId : undefined}>
      {title && (
        <h2 id={titleId} className="mb-3 text-title font-semibold text-text-primary">
          {title}
        </h2>
      )}
      {children}
    </Card>
  );
}
