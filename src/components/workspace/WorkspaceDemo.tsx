"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { ActionBanner, type ActionBannerProps, type ActionBannerVariant } from "./ActionBanner";
import { AsideCard } from "./AsideCard";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { WorkspaceLayout } from "./WorkspaceLayout";

const VARIANTS: ActionBannerVariant[] = ["your-turn", "waiting", "danger", "info"];

const BANNERS: Record<ActionBannerVariant, Omit<ActionBannerProps, "variant">> = {
  "your-turn": {
    title: "Your move: review the delivery",
    body: "Approve it to release the payment, or ask for changes.",
    countdown: "4 days left",
    primary: <Button>Approve and release</Button>,
    secondary: <Button variant="secondary">Request changes</Button>,
  },
  waiting: {
    title: "Waiting for the freelancer",
    body: "They are working on the order. You can review it once it is delivered.",
  },
  danger: {
    title: "The payment did not go through",
    body: "No funds were moved. Try again.",
    primary: <Button variant="danger">Retry payment</Button>,
  },
  info: { title: "This order is completed", body: "Both sides can leave a review for 7 days." },
};

/** Every slot of the workspace template with placeholder content, for `/labs/workspace`. */
export function WorkspaceDemo(): React.JSX.Element {
  const [variant, setVariant] = useState<ActionBannerVariant>("your-turn");

  return (
    <WorkspaceLayout
      header={
        <WorkspaceHeader
          backHref="/labs/workspace"
          backLabel="All orders"
          title="Landing page redesign for a small coffee roaster"
          subtitle="You're the client"
          meta="Order 1024"
          badge={<StatusBadge kind="order" status="DELIVERED" />}
        />
      }
      actionBanner={<ActionBanner variant={variant} {...BANNERS[variant]} />}
      asideSummary={
        <Card elevation="small" padding="sm">
          <SummaryRows />
        </Card>
      }
      progress={
        <Card padding="sm">
          <p className="text-helper text-text-secondary">Progress</p>
        </Card>
      }
      main={
        <div className="space-y-6">
          <Card>
            <h2 className="mb-3 text-title font-semibold text-text-primary">Banner variant</h2>
            <div className="flex flex-wrap gap-3">
              {VARIANTS.map((name) => (
                <Button
                  key={name}
                  variant="secondary"
                  aria-pressed={variant === name}
                  className="aria-pressed:shadow-inset"
                  onClick={() => setVariant(name)}
                >
                  {name}
                </Button>
              ))}
            </div>
          </Card>
          <Card className="min-h-[900px]">
            <h2 className="mb-3 text-title font-semibold text-text-primary">Main</h2>
            <p className="break-all font-mono text-caption text-text-secondary">{"0123456789abcdef".repeat(8)}</p>
          </Card>
        </div>
      }
      aside={
        <div className="space-y-6">
          <AsideCard title="Payment">
            <SummaryRows />
          </AsideCard>
          <AsideCard title="Freelancer">
            <p className="text-body text-text-primary">Example freelancer</p>
          </AsideCard>
        </div>
      }
    />
  );
}

function SummaryRows(): React.JSX.Element {
  return (
    <dl className="space-y-2 text-body">
      <div className="flex justify-between gap-3">
        <dt className="text-text-secondary">Amount</dt>
        <dd className="font-semibold text-text-primary">$300.00 USDC</dd>
      </div>
      <div className="flex justify-between gap-3">
        <dt className="text-text-secondary">Review by</dt>
        <dd className="font-semibold text-text-primary">Jan 10</dd>
      </div>
    </dl>
  );
}
