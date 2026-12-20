import { getInitials } from "@/lib/marketplace-display";

/** A person's picture, or their initials. Decorative: the name goes next to it. */
export function Avatar({ name, url }: { name: string; url?: string | null }): React.JSX.Element {
  return url ? (
    <img src={url} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary text-body font-semibold text-white"
    >
      {getInitials(name)}
    </span>
  );
}
