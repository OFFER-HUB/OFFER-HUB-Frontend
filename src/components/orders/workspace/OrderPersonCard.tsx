import { ButtonLink } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { AsideCard } from "@/components/workspace";
import type { OrderRole, ROLE_LABEL } from "@/constants/glossary";
import { getInitials, getMarketplaceUserDisplayName } from "@/lib/marketplace-display";
import type { OrderParticipant } from "@/types/order.types";

interface OrderPersonCardProps {
  role: (typeof ROLE_LABEL)[OrderRole];
  person: OrderParticipant | undefined;
}

/** The other side of the order, with a way to write to them. */
export function OrderPersonCard({ role, person }: OrderPersonCardProps): React.JSX.Element {
  const name = getMarketplaceUserDisplayName(person, role);
  return (
    <AsideCard>
      <div className="flex items-center gap-3">
        {person?.avatarUrl ? (
          <img src={person.avatarUrl} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden="true"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-body font-semibold text-white"
          >
            {getInitials(name)}
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-body font-semibold text-text-primary">{name}</p>
          <p className="text-helper text-text-secondary">{role}</p>
        </div>
      </div>
      {person?.id && (
        <ButtonLink
          href={`/app/chat?userId=${person.id}`}
          variant="secondary"
          fullWidth
          className="mt-4"
          iconLeft={<Icon path={ICON_PATHS.chat} size="sm" />}
        >
          Message
        </ButtonLink>
      )}
    </AsideCard>
  );
}
