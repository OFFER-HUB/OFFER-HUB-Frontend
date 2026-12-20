import { MODE_LABEL } from "@/constants/glossary";
import type { UserMode } from "@/stores/mode-store";

/** "Hiring · Orders": the mode, then the section. */
export function pageTitle(mode: UserMode, section: string): string {
  return `${MODE_LABEL[mode]} · ${section}`;
}
