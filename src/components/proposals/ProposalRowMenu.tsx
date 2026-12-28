"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import type { Application } from "@/types/application.types";

const ITEM = "flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-body text-text-primary hover:bg-background focus-visible:bg-background focus-visible:outline-none";

interface ProposalRowMenuProps {
  proposal: Application;
  name: string;
  /** Missing when the proposal can no longer be declined. */
  onDecline?: () => Promise<void>;
}

/** ⋯ on a row: View profile, Message, and Not a fit with a confirmation. */
export function ProposalRowMenu({ proposal, name, onDecline }: ProposalRowMenuProps): React.JSX.Element | null {
  const menuId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isDeclining, setIsDeclining] = useState(false);
  const wrapper = useRef<HTMLDivElement>(null);
  const freelancerId = proposal.freelancer?.id;

  useEffect(() => {
    if (!isOpen) return undefined;
    const close = (event: MouseEvent | KeyboardEvent): void => {
      if (event instanceof KeyboardEvent ? event.key === "Escape" : !wrapper.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [isOpen]);

  if (!freelancerId && !onDecline) return null;

  return (
    <div ref={wrapper} className="relative">
      <button
        type="button"
        aria-label={COPY.menu(name)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls={menuId}
        onClick={() => setIsOpen(!isOpen)}
        className="flex size-11 cursor-pointer items-center justify-center rounded-xl text-text-secondary hover:bg-background hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <Icon path={ICON_PATHS.dots} size="sm" />
      </button>
      {isOpen && (
        <div id={menuId} role="menu" className="absolute right-0 z-20 mt-1 w-48 rounded-xl bg-surface p-1 shadow-raised">
          {freelancerId && (
            <>
              <Link role="menuitem" href={`/marketplace/freelancers/${freelancerId}`} target="_blank" rel="noopener noreferrer" className={ITEM}>
                {COPY.viewProfile}
              </Link>
              <Link role="menuitem" href={`/app/chat?userId=${freelancerId}`} className={ITEM}>
                {COPY.message}
              </Link>
            </>
          )}
          {onDecline && (
            <button
              type="button"
              role="menuitem"
              className={`${ITEM} text-danger`}
              onClick={() => {
                setIsOpen(false);
                setIsConfirming(true);
              }}
            >
              {COPY.notAFit}
            </button>
          )}
        </div>
      )}
      {onDecline && (
        <ConfirmationModal
          isOpen={isConfirming}
          onClose={() => setIsConfirming(false)}
          onConfirm={async () => {
            setIsDeclining(true);
            await onDecline();
            setIsDeclining(false);
            setIsConfirming(false);
          }}
          title={COPY.notAFitConfirm.title}
          message={COPY.notAFitConfirm.body(name)}
          confirmText={COPY.notAFitConfirm.confirm}
          cancelText={COPY.notAFitConfirm.cancel}
          variant="danger"
          isLoading={isDeclining}
        />
      )}
    </div>
  );
}
