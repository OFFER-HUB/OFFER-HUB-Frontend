"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { getApplicationById } from "@/lib/api/applications";
import { HIGHLIGHT_PARAM } from "@/lib/routes";
import type { Application } from "@/types/application.types";

/** How long the ring stays around the proposal the link pointed at. */
export const HIGHLIGHT_MS = 2000;

/** The DOM id of a proposal card, so a link can point at it. */
export const proposalCardId = (applicationId: string): string => `proposal-${applicationId}`;

export interface UseHighlightedProposalArgs {
  token: string | null;
  applications: Application[];
  isLoading: boolean;
  /** Makes sure the list isn't filtered to another status. */
  showAll: () => void;
  /** Puts a proposal the list left out at its top. */
  prepend: (application: Application) => void;
}

/**
 * Reads `?highlight=` on My proposals: scrolls to that proposal, moves focus
 * to its heading and rings it for 2 seconds (H-07). Runs once per link.
 */
export function useHighlightedProposal({
  token,
  applications,
  isLoading,
  showAll,
  prepend,
}: UseHighlightedProposalArgs): string | null {
  const highlightId = useSearchParams().get(HIGHLIGHT_PARAM);
  const [activeId, setActiveId] = useState<string | null>(null);
  const handled = useRef<string | null>(null);
  const fetched = useRef<string | null>(null);

  useEffect(() => {
    if (highlightId) showAll();
    // Only when the link changes, not when the filter does
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [highlightId]);

  useEffect(() => {
    if (!highlightId || isLoading || handled.current === highlightId) return;

    const listed = applications.some((app) => app.id === highlightId);
    if (!listed) {
      // Not in this page of the list: fetch it once, or leave it if it's gone
      if (!token || fetched.current === highlightId) return;
      fetched.current = highlightId;
      getApplicationById(token, highlightId)
        .then(prepend)
        .catch(() => undefined);
      return;
    }

    const card = document.getElementById(proposalCardId(highlightId));
    if (!card) return;
    handled.current = highlightId;
    card.scrollIntoView({ block: "center" });
    card.querySelector<HTMLElement>("[data-proposal-heading]")?.focus({ preventScroll: true });
    setActiveId(highlightId);
  }, [highlightId, applications, isLoading, token, prepend]);

  useEffect(() => {
    if (!activeId) return;
    const timer = setTimeout(() => setActiveId(null), HIGHLIGHT_MS);
    return () => clearTimeout(timer);
  }, [activeId]);

  return activeId;
}
