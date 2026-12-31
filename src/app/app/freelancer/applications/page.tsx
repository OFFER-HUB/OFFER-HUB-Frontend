"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { getMyApplications, withdrawApplication } from "@/lib/api/applications";
import { ICON_PATHS, LoadingSpinner } from "@/components/ui/Icon";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmationModal } from "@/components/ui/ConfirmationModal";
import { ApplicationCard } from "@/components/offers/ApplicationCard";
import { cn } from "@/lib/cn";
import type { Application, ApplicationStatus } from "@/types/application.types";
import { PROPOSAL_STATUS } from "@/constants/status-map";
import { pageTitle } from "@/lib/page-title";
import { proposalCardId, useHighlightedProposal } from "@/hooks/useHighlightedProposal";

const FILTER_STATUSES: ApplicationStatus[] = [
  "PENDING",
  "SHORTLISTED",
  "CHOSEN",
  "ON_HOLD",
  "HIRED",
  "REJECTED",
  "WITHDRAWN",
];

export default function MyApplicationsPage(): React.JSX.Element {
  return (
    <Suspense fallback={<PageSpinner />}>
      <MyApplications />
    </Suspense>
  );
}

function PageSpinner(): React.JSX.Element {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <LoadingSpinner className="text-primary" />
    </div>
  );
}

function MyApplications(): React.JSX.Element {
  const { token } = useAuthStore();
  const router = useRouter();

  const [applications, setApplications] = useState<Application[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<ApplicationStatus | "ALL">("ALL");
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);

  const showAll = useCallback(() => setFilterStatus("ALL"), []);
  const prepend = useCallback(
    (app: Application) => setApplications((prev) => (prev.some((a) => a.id === app.id) ? prev : [app, ...prev])),
    []
  );
  const highlightedId = useHighlightedProposal({ token, applications, isLoading, showAll, prepend });

  useEffect(() => {
    async function fetchApplications() {
      if (!token) return;

      setIsLoading(true);
      try {
        const filters = filterStatus !== "ALL" ? { status: filterStatus } : undefined;
        const apps = await getMyApplications(token, filters);
        setApplications(apps);
      } catch (error) {
        console.error("Failed to fetch applications:", error);
      } finally {
        setIsLoading(false);
      }
    }

    fetchApplications();
  }, [token, filterStatus]);

  async function handleWithdraw() {
    if (!token || !withdrawingId) return;

    try {
      await withdrawApplication(token, withdrawingId);
      setApplications((prev) => prev.filter((app) => app.id !== withdrawingId));
    } catch (error) {
      console.error("Failed to withdraw application:", error);
    } finally {
      setWithdrawingId(null);
    }
  }

  if (isLoading) return <PageSpinner />;

  return (
    <>
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-text-primary mb-2">{pageTitle("freelancer", "Proposals")}</h1>
          <p className="text-text-secondary">Track the proposals you sent</p>
        </div>

        {/* Filters */}
        <div
          className={cn(
            "p-4 mb-6 rounded-3xl bg-white",
            "shadow-[6px_6px_12px_#d1d5db,-6px_-6px_12px_#ffffff]"
          )}
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setFilterStatus("ALL")}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                filterStatus === "ALL"
                  ? "bg-primary text-white"
                  : "bg-background text-text-secondary hover:text-text-primary"
              )}
            >
              All
            </button>
            {FILTER_STATUSES.map((status) => (
              <button
                type="button"
                key={status}
                onClick={() => setFilterStatus(status)}
                className={cn(
                  "px-4 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer",
                  filterStatus === status
                    ? "bg-primary text-white"
                    : "bg-background text-text-secondary hover:text-text-primary"
                )}
              >
                {PROPOSAL_STATUS[status].label}
              </button>
            ))}
          </div>
        </div>

        {/* Applications List */}
        {applications.length === 0 ? (
          <EmptyState
            icon={ICON_PATHS.briefcase}
            message="No proposals yet. Find a job and send your first one."
            actionLabel="Find work"
            onAction={() => router.push("/marketplace/offers")}
          />
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <ApplicationCard
                key={app.id}
                id={proposalCardId(app.id)}
                highlighted={app.id === highlightedId}
                application={app}
                onWithdraw={setWithdrawingId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Withdraw Confirmation */}
      <ConfirmationModal
        isOpen={!!withdrawingId}
        onClose={() => setWithdrawingId(null)}
        onConfirm={handleWithdraw}
        title="Withdraw proposal"
        message="Are you sure you want to withdraw this proposal? This action cannot be undone."
        confirmText="Withdraw"
        variant="warning"
      />
    </>
  );
}
