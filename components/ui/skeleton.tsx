import { cn } from "@/lib/utils";

/** Shimmering placeholder block. Use `style` for custom dimensions. */
export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div aria-hidden="true" className={cn("skeleton", className)} {...props} />;
}
