import { FlagIcon } from "./icons";

export const PRIORITY_COLORS: Record<number, string> = {
  1: "#6fdc3f",
  2: "#f5b800",
  3: "#c5003c",
};

export function PriorityFlag({
  priority,
  className = "h-4 w-4",
}: {
  priority: number;
  className?: string;
}) {
  if (!priority || !PRIORITY_COLORS[priority]) return null;
  return (
    <FlagIcon
      className={className}
      style={{ color: PRIORITY_COLORS[priority] }}
    />
  );
}
