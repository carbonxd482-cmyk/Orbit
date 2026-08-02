import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind class names safely, resolving conflicting utility classes
 * (e.g. `p-2` vs `p-4`) in favor of the one that appears last. Used by
 * every component in the design system — this is the one and only place
 * class-merging logic should live.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
