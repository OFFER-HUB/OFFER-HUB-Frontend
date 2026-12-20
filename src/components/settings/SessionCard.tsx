import { formatDistanceToNow } from "date-fns";
import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { Card } from "@/components/ui/Card";
import type { Session } from "@/lib/api/sessions";

interface SessionCardProps {
  session: Session;
  onRevoke: (id: string) => void;
  isRevoking: boolean;
}

export function SessionCard({
  session,
  onRevoke,
  isRevoking,
}: SessionCardProps): React.JSX.Element {
  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType.toLowerCase()) {
      case "mobile":
        return ICON_PATHS.mobile;
      case "tablet":
        return ICON_PATHS.tablet;
      case "desktop":
      default:
        return ICON_PATHS.desktop;
    }
  };

  const relativeTime = session.lastActivity
    ? formatDistanceToNow(new Date(session.lastActivity), { addSuffix: true })
    : "Unknown";

  return (
    <Card
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5"
    >
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon path={getDeviceIcon(session.deviceType)} size="lg" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h3 className="font-semibold text-text-primary">
              {session.os} &bull; {session.browser}
            </h3>
            {session.isCurrent && (
              <span className="inline-flex items-center rounded-full bg-success/10 px-2 py-0.5 text-xs font-medium text-success border border-success/20">
                Current Session
              </span>
            )}
          </div>
          <p className="text-sm text-text-secondary flex items-center gap-1.5 mb-1">
            <Icon path={ICON_PATHS.mapPin} size="sm" />
            {session.ip}
          </p>
          <p className="text-xs text-text-secondary">Last active {relativeTime}</p>
        </div>
      </div>

      {!session.isCurrent && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => onRevoke(session.id)}
          loading={isRevoking}
          className="min-w-[100px] text-danger hover:text-danger-hover"
        >
          Sign out
        </Button>
      )}
    </Card>
  );
}
