import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Without this, the elevation and text sizes from globals.css don't override other
// shadows and sizes, and `text-body` is dropped as if it were a colour
const twMerge = extendTailwindMerge({
  extend: { theme: { shadow: ["raised", "small", "inset"], text: ["caption", "helper", "body", "title"] } },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
