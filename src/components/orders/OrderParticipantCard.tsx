"use client";

import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import type { OrderParticipant } from "@/types/order.types";
import { getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import type { OrderRole, ROLE_LABEL } from "@/constants/glossary";

interface OrderParticipantCardProps {
  title: (typeof ROLE_LABEL)[OrderRole];
  participant: OrderParticipant | undefined;
}

export function OrderParticipantCard({
  title,
  participant,
}: OrderParticipantCardProps): React.JSX.Element {
  const displayName = getMarketplaceUserDisplayName(participant, title);
  const handle = participant?.username ? `@${participant.username}` : null;
  const initial = participant ? displayName.charAt(0).toUpperCase() : "?";

  return (
    <Card className="sm:p-7 flex flex-col justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-text-secondary mb-4">{title}</p>

        <div className="flex items-center gap-3.5 mb-5">
          {participant?.avatarUrl ? (
            <img
              src={participant.avatarUrl}
              alt={displayName}
              className="w-14 h-14 rounded-2xl object-cover shadow-small"
            />
          ) : (
            <div className="w-14 h-14 rounded-2xl bg-primary text-white flex items-center justify-center font-extrabold text-lg shadow-small">
              {initial}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <h3 className="font-bold text-base text-text-primary truncate">{displayName}</h3>
            {handle && <p className="text-helper text-text-secondary">{handle}</p>}
          </div>
        </div>
      </div>

      {participant?.id && (
        <div className="pt-2 border-t border-border-light">
          <ButtonLink
            href={`/app/chat?userId=${participant.id}`}
            variant="secondary"
            size="sm"
            fullWidth
            iconLeft={<Icon path={ICON_PATHS.chat} size="sm" className="text-primary" />}
            className="text-text-primary hover:text-text-primary"
          >
            Open Direct Chat
          </ButtonLink>
        </div>
      )}
    </Card>
  );
}
