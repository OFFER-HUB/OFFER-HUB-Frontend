"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PROPOSALS_COPY } from "@/constants/proposals-copy";
import { getOfferApplications, shortlistApplication, updateApplicationStatus } from "@/lib/api/applications";
import { compareProposals, type ProposalFilter, type ProposalSort } from "@/lib/proposals/compare";
import { useAuthStore } from "@/stores/auth-store";
import type { Application, ApplicationApiError } from "@/types/application.types";

export interface UseOfferProposalsParams {
  /** Null until the job is loaded. */
  offerId: string | null;
  budget: string | number;
  jobDays?: number | null;
  /** Changes when the job is read again, so its proposals are read again too. */
  reloadKey?: unknown;
}

export interface UseOfferProposalsResult {
  /** Every proposal of the job, as the API sent them. */
  proposals: Application[];
  /** The proposals as the client compares them: filtered and sorted. */
  shown: Application[];
  shortlistedCount: number;
  /** Only the first time: later reads keep the list on screen. */
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  sort: ProposalSort;
  setSort: (sort: ProposalSort) => void;
  filter: ProposalFilter;
  setFilter: (filter: ProposalFilter) => void;
  toggleShortlist: (id: string) => Promise<void>;
  decline: (id: string) => Promise<void>;
  /** What failed on each row, by proposal id. */
  rowErrors: Record<string, string>;
}

const messageOf = (cause: unknown): string => (cause as ApplicationApiError)?.message || PROPOSALS_COPY.rowError;

/**
 * The proposals of one of the client's jobs (H-03): read, sorted, filtered to
 * the shortlist, and shortlisted or declined row by row. A shortlist change
 * shows at once and goes back if the API refuses it.
 */
export function useOfferProposals({ offerId, budget, jobDays, reloadKey }: UseOfferProposalsParams): UseOfferProposalsResult {
  const token = useAuthStore((state) => state.token);
  const [proposals, setProposals] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<ProposalSort>("newest");
  const [filter, setFilter] = useState<ProposalFilter>("all");
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});

  const refetch = useCallback(async (): Promise<void> => {
    if (!token || !offerId) return;
    try {
      setProposals(await getOfferApplications(token, offerId));
      setError(null);
    } catch (cause) {
      console.error("Failed to load the proposals:", cause);
      setError(PROPOSALS_COPY.loadError);
    } finally {
      setIsLoading(false);
    }
  }, [token, offerId]);

  useEffect(() => {
    void refetch();
  }, [refetch, reloadKey]);

  const setRowError = (id: string, message: string | null): void =>
    setRowErrors((current) => {
      const next = { ...current };
      if (message) next[id] = message;
      else delete next[id];
      return next;
    });

  const toggleShortlist = async (id: string): Promise<void> => {
    const proposal = proposals.find((p) => p.id === id);
    if (!token || !proposal || (proposal.status !== "PENDING" && proposal.status !== "SHORTLISTED")) return;
    const before = proposal.status;
    const shortlisted = before === "PENDING";
    const setStatus = (status: Application["status"]): void =>
      setProposals((current) => current.map((p) => (p.id === id ? { ...p, status } : p)));
    setRowError(id, null);
    setStatus(shortlisted ? "SHORTLISTED" : "PENDING");
    try {
      const saved = await shortlistApplication(token, id, shortlisted);
      setStatus(saved.status);
    } catch (cause) {
      console.error("Failed to update the shortlist:", cause);
      setStatus(before);
      setRowError(id, messageOf(cause));
      // The job may have moved on (a proposal was chosen): show where it is now
      if ((cause as ApplicationApiError)?.status === 409) void refetch();
    }
  };

  const decline = async (id: string): Promise<void> => {
    if (!token) return;
    setRowError(id, null);
    try {
      const saved = await updateApplicationStatus(token, id, { status: "REJECTED" });
      setProposals((current) => current.map((p) => (p.id === id ? { ...p, status: saved.status ?? "REJECTED" } : p)));
    } catch (cause) {
      console.error("Failed to decline the proposal:", cause);
      setRowError(id, messageOf(cause));
    }
  };

  const shown = useMemo(() => compareProposals(proposals, { sort, filter, budget, jobDays }), [proposals, sort, filter, budget, jobDays]);
  const shortlistedCount = proposals.filter((p) => p.status === "SHORTLISTED").length;

  return {
    proposals,
    shown,
    shortlistedCount,
    isLoading,
    error,
    refetch,
    sort,
    setSort,
    filter,
    setFilter,
    toggleShortlist,
    decline,
    rowErrors,
  };
}
