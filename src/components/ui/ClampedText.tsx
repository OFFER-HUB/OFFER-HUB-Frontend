"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

const LINES_CLASS = { 2: "line-clamp-2", 3: "line-clamp-3", 6: "line-clamp-6" } as const;

interface ClampedTextProps {
  children: string;
  lines: keyof typeof LINES_CLASS;
  moreLabel?: string;
  lessLabel?: string;
}

/** A text cut after a few lines, with a button to read the rest only when there is more. */
export function ClampedText({ children, lines, moreLabel = "Read more", lessLabel = "Read less" }: ClampedTextProps): React.JSX.Element {
  const textRef = useRef<HTMLParagraphElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isCut, setIsCut] = useState(false);

  // How many lines the text takes depends on the width, so it is measured
  useEffect(() => {
    if (isOpen) return undefined;
    const measure = (): void => {
      const text = textRef.current;
      if (text) setIsCut(text.scrollHeight > text.clientHeight + 1);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [isOpen, children]);

  return (
    <div>
      <p ref={textRef} className={cn("whitespace-pre-wrap break-words text-body text-text-primary", !isOpen && LINES_CLASS[lines])}>
        {children}
      </p>
      {isCut && (
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="inline-flex min-h-11 cursor-pointer items-center text-helper font-semibold text-primary hover:underline"
        >
          {isOpen ? lessLabel : moreLabel}
        </button>
      )}
    </div>
  );
}
