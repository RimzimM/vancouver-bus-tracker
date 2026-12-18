export function RouteBadge({ route, color, textColor, size = "md" }: { route: string; color: string; textColor: string; size?: "sm" | "md" }) {
  return (
    <span
      className={`inline-flex min-w-10 items-center justify-center rounded-md font-bold tabular-nums ${
        size === "sm" ? "px-1.5 py-0.5 text-xs" : "px-2 py-1 text-sm"
      }`}
      style={{ background: `#${color}`, color: `#${textColor}` }}
    >
      {route}
    </span>
  );
}
