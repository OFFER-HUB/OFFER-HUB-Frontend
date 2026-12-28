"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";
import { PROPOSALS_COPY as COPY } from "@/constants/proposals-copy";
import { cn } from "@/lib/cn";
import type { ProposalFilter, ProposalSort } from "@/lib/proposals/compare";

interface ProposalsSortControlProps {
  sort: ProposalSort;
  onSort: (sort: ProposalSort) => void;
  filter: ProposalFilter;
  onFilter: (filter: ProposalFilter) => void;
  shortlistedCount: number;
}

const TAB = "min-h-11 cursor-pointer rounded-xl px-4 text-body font-semibold transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** All · Shortlisted, and the sort. On a phone they fold behind "Sort & filter". */
export function ProposalsSortControl({ sort, onSort, filter, onFilter, shortlistedCount }: ProposalsSortControlProps): React.JSX.Element {
  const selectId = useId();
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const filters: [ProposalFilter, string][] = [
    ["all", COPY.filter.all],
    ["shortlisted", COPY.filter.shortlisted(shortlistedCount)],
  ];

  return (
    <div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="min-h-11 lg:hidden"
        aria-expanded={isOpen}
        aria-controls={panelId}
        iconLeft={<Icon path={ICON_PATHS.list} size="sm" />}
        onClick={() => setIsOpen(!isOpen)}
      >
        {COPY.sortAndFilter}
      </Button>
      <div id={panelId} className={cn("mt-3 flex-col gap-3 lg:mt-0 lg:flex lg:flex-row lg:items-center lg:justify-between", isOpen ? "flex" : "hidden")}>
        <div role="group" aria-label={COPY.filter.label} className="inline-flex w-fit gap-1 rounded-2xl bg-background p-1 shadow-inset">
          {filters.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => onFilter(value)}
              className={cn(TAB, filter === value ? "bg-primary text-white shadow-small" : "text-text-secondary hover:text-text-primary")}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor={selectId} className="text-body font-semibold text-text-primary">
            {COPY.sort.label}
          </label>
          <select
            id={selectId}
            value={sort}
            onChange={(event) => onSort(event.target.value as ProposalSort)}
            className="min-h-11 cursor-pointer rounded-xl bg-background px-3 text-body text-text-primary shadow-inset outline-none focus:ring-2 focus:ring-primary"
          >
            {COPY.sort.options.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
