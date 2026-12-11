"use client";

import { Heart, Loader2 } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { toggleWishlistAction } from "@/app/actions/wishlist";
import { cn } from "@/lib/utils";

/**
 * Wishlist heart. Signed-out visitors are routed to /login?next=<here> —
 * the button never pretends an action succeeded. The state is seeded
 * server-side (`initial`) and kept optimistic after each toggle.
 */
export function WishlistButton({
  productId,
  initial = false,
  label = "wishlist",
  className,
}: {
  productId: string;
  initial?: boolean;
  /** Product name fragment for the aria label */
  label?: string;
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [wishlisted, setWishlisted] = useState(initial);
  const [pending, startTransition] = useTransition();

  function handleToggle() {
    startTransition(async () => {
      const result = await toggleWishlistAction(productId);
      if (result.unauthenticated) {
        router.push(`/login?next=${encodeURIComponent(pathname)}`);
        return;
      }
      if (result.ok) {
        setWishlisted(result.wishlisted);
        router.refresh(); // sync hearts rendered elsewhere
      }
    });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={pending}
      aria-pressed={wishlisted}
      aria-label={wishlisted ? `Remove ${label} from wishlist` : `Add ${label} to wishlist`}
      className={cn(
        "inline-flex size-9 items-center justify-center rounded-md border border-line bg-surface-1/90 backdrop-blur-sm transition-colors",
        "hover:border-line-strong hover:text-fg focus-visible:outline-2 focus-visible:outline-accent",
        wishlisted ? "text-accent" : "text-fg-subtle",
        pending && "opacity-60",
        className,
      )}
    >
      {pending ? (
        <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      ) : (
        <Heart
          className="size-4"
          aria-hidden="true"
          fill={wishlisted ? "currentColor" : "none"}
        />
      )}
    </button>
  );
}
