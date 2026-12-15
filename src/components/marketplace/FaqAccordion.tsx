"use client";

import { useState } from "react";
import { Icon, ICON_PATHS } from "@/components/ui/Icon";

export interface FaqEntry {
  question: string;
  answer: string;
}

interface FaqAccordionProps {
  faqs: FaqEntry[];
  /** Index open by default; pass null to start collapsed. */
  defaultOpenIndex?: number | null;
}

/** Collapsible FAQ list used by the marketplace offer and service detail pages. */
export function FaqAccordion({
  faqs,
  defaultOpenIndex = 0,
}: FaqAccordionProps): React.JSX.Element {
  const [openIndex, setOpenIndex] = useState<number | null>(defaultOpenIndex);

  return (
    <div className="space-y-3">
      {faqs.map((faq, index) => {
        const isOpen = openIndex === index;
        return (
          <div
            key={faq.question}
            className="rounded-2xl bg-white/60 shadow-[2px_2px_6px_#e2e8f0] border border-white overflow-hidden transition-all duration-200"
          >
            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : index)}
              className="w-full flex items-center justify-between p-4 sm:p-5 text-left text-sm font-bold text-[#111827]"
            >
              <span>{faq.question}</span>
              <Icon
                path={isOpen ? ICON_PATHS.chevronDown : ICON_PATHS.chevronRight}
                size="sm"
                className="text-text-secondary flex-shrink-0"
              />
            </button>
            {isOpen && (
              <div className="px-4 pb-4 sm:px-5 sm:pb-5 text-xs sm:text-sm text-text-secondary leading-relaxed border-t border-black/5 pt-3">
                {faq.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
