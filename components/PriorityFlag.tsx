import { FlagIcon } from "./icons";

export const PRIORITY_COLORS: Record<number, string> = {
  1: "#FFCC00",
  2: "#FF9500",
  3: "#FF3B30",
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
