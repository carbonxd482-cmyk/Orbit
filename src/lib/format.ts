/**
 * Presentation-layer formatting helpers. Kept separate from utils.ts
 * (which is reserved for the cn() class-merge helper) so this file can
 * grow independently as more pages need human-readable formatting.
 */

/** Format a byte count as a human-readable file size string. */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  );
  const value = bytes / Math.pow(1024, exponent);
  const formatted = exponent === 0 ? value.toString() : value.toFixed(1);
  return `${formatted} ${units[exponent]}`;
}

/** Format a timestamp as a relative "time ago" string (e.g. "3h ago"). */
export function formatRelativeTime(date: Date | string): string {
  const target = typeof date === "string" ? new Date(date) : date;
  const diffMs = Date.now() - target.getTime();
  const diffSeconds = Math.round(diffMs / 1000);

  const thresholds: [number, string][] = [
    [60, "s"],
    [60, "m"],
    [24, "h"],
    [7, "d"],
    [4.345, "w"],
    [12, "mo"],
  ];

  let value = diffSeconds;
  let unit = "s";
  for (const [amount, label] of thresholds) {
    if (Math.abs(value) < amount) break;
    value = Math.round(value / amount);
    unit = label;
  }

  return `${value}${unit} ago`;
}

/** Format a number of minutes as a short human-readable duration. */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining === 0 ? `${hours}h` : `${hours}h ${remaining}m`;
}

/** Get initials (up to 2 characters) from a display name, for avatar fallbacks. */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0]}${parts[parts.length - 1]![0]}`.toUpperCase();
}
