import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without this, the elevation utilities from globals.css don't override other shadows
const twMerge = extendTailwindMerge({
  extend: { theme: { shadow: ["raised", "small", "inset"] } },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
